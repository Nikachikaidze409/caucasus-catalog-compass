ALTER TABLE public.supplier_import_rows
  ADD COLUMN updated_at timestamptz NOT NULL DEFAULT now(),
  ADD COLUMN stage_key text NOT NULL DEFAULT '';
UPDATE public.supplier_import_rows SET stage_key = sheet || ':' || COALESCE(row_number, 0) WHERE classification <> 'missing';
CREATE UNIQUE INDEX supplier_import_rows_stage_key_unique ON public.supplier_import_rows(job_id, stage_key) WHERE stage_key <> '';
ALTER TABLE public.supplier_import_jobs
  ADD COLUMN staging_token uuid,
  ADD COLUMN staging_expires_at timestamptz;
ALTER TABLE public.supplier_import_jobs ALTER COLUMN created_by SET DEFAULT auth.uid();

CREATE TABLE public.supplier_import_row_corrections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id uuid NOT NULL REFERENCES public.supplier_import_jobs(id) ON DELETE CASCADE,
  row_id uuid NOT NULL,
  sheet text NOT NULL,
  row_number integer,
  before jsonb NOT NULL,
  after jsonb NOT NULL,
  errors jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX supplier_import_row_corrections_job_idx ON public.supplier_import_row_corrections(job_id, created_at);
GRANT SELECT ON public.supplier_import_row_corrections TO authenticated;
GRANT ALL ON public.supplier_import_row_corrections TO service_role;
ALTER TABLE public.supplier_import_row_corrections ENABLE ROW LEVEL SECURITY;
CREATE POLICY admin_select ON public.supplier_import_row_corrections FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));

CREATE OR REPLACE FUNCTION public.begin_import_staging(_job uuid, _token uuid, _total integer, _sheets integer) RETURNS jsonb LANGUAGE plpgsql SET search_path = public AS $$
DECLARE _status text;
BEGIN
  PERFORM require_admin();
  SELECT status INTO _status FROM supplier_import_jobs WHERE id = _job FOR UPDATE;
  IF _status IS NULL OR _status <> 'staging' THEN RAISE EXCEPTION 'Import is not open for staging'; END IF;
  IF _total <= 0 OR _sheets <= 0 THEN RAISE EXCEPTION 'The selected workbook has no rows to import'; END IF;
  IF EXISTS (SELECT 1 FROM supplier_import_jobs WHERE id = _job AND staging_token IS NOT NULL AND staging_token IS DISTINCT FROM _token AND staging_expires_at > now()) THEN
    RAISE EXCEPTION 'Another administrator is staging this import. Try again shortly.' USING ERRCODE = '40001';
  END IF;
  DELETE FROM supplier_import_rows WHERE job_id = _job AND classification <> 'missing';
  UPDATE supplier_import_jobs SET staging_token = _token, staging_expires_at = now() + interval '15 minutes', total_rows = _total, sheets_count = _sheets, staged_rows = 0, summary = '{}'::jsonb WHERE id = _job;
  RETURN jsonb_build_object('job', _job, 'total_rows', _total);
END $$;

CREATE OR REPLACE FUNCTION public.stage_import_rows(_job uuid, _token uuid, _rows jsonb) RETURNS jsonb LANGUAGE plpgsql SET search_path = public AS $$
DECLARE _count integer; _staged integer;
BEGIN
  PERFORM require_admin();
  IF jsonb_typeof(_rows) <> 'array' OR jsonb_array_length(_rows) > 500 THEN RAISE EXCEPTION 'A staging batch must contain 1 to 500 rows'; END IF;
  PERFORM 1 FROM supplier_import_jobs WHERE id = _job AND status = 'staging' AND staging_token = _token AND staging_expires_at > now() FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'The staging session expired or belongs to another administrator. Resume the same file.' USING ERRCODE = '40001'; END IF;
  INSERT INTO supplier_import_rows(job_id, sheet, row_number, raw, hyperlinks, incoming, proposed, errors, match_key, stage_key)
  SELECT _job, x.sheet, x.row_number, x.raw, x.hyperlinks, x.incoming, x.proposed, x.errors, x.match_key, x.sheet || ':' || x.row_number
  FROM jsonb_to_recordset(_rows) AS x(sheet text, row_number integer, raw jsonb, hyperlinks jsonb, incoming jsonb, proposed jsonb, errors jsonb, match_key text)
  ON CONFLICT (job_id, stage_key) WHERE stage_key <> '' DO UPDATE SET
    raw = EXCLUDED.raw, hyperlinks = EXCLUDED.hyperlinks, incoming = EXCLUDED.incoming, proposed = EXCLUDED.proposed,
    errors = EXCLUDED.errors, match_key = EXCLUDED.match_key, classification = 'new', decision = 'pending', existing = NULL,
    supplier_product_id = NULL, master_product_id = NULL, baseline_updated_at = NULL, updated_at = now();
  GET DIAGNOSTICS _count = ROW_COUNT;
  SELECT count(*) INTO _staged FROM supplier_import_rows WHERE job_id = _job AND classification <> 'missing';
  UPDATE supplier_import_jobs SET staged_rows = _staged, staging_expires_at = now() + interval '15 minutes' WHERE id = _job;
  RETURN jsonb_build_object('received', _count, 'staged_rows', _staged);
END $$;

CREATE OR REPLACE FUNCTION public.decide_import_rows(_job uuid, _ids uuid[], _decision text, _filter text DEFAULT 'all') RETURNS jsonb LANGUAGE plpgsql SET search_path = public AS $$
DECLARE _count integer;
BEGIN
  PERFORM require_admin();
  IF _decision NOT IN ('pending','approved','rejected','excluded') THEN RAISE EXCEPTION 'Unknown import decision'; END IF;
  PERFORM 1 FROM supplier_import_jobs WHERE id = _job AND status = 'review' FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Import is not open for review'; END IF;
  UPDATE supplier_import_rows SET decision = _decision, updated_at = now()
  WHERE job_id = _job AND (_ids IS NULL OR id = ANY(_ids))
    AND (_filter = 'all' OR classification = _filter)
    AND (_ids IS NOT NULL OR decision = 'pending')
    AND (_decision <> 'approved' OR classification NOT IN ('invalid','duplicate'));
  GET DIAGNOSTICS _count = ROW_COUNT;
  RETURN jsonb_build_object('total', _count);
END $$;

CREATE OR REPLACE FUNCTION public.correct_import_row(_row uuid, _expected_updated_at timestamptz, _proposed jsonb) RETURNS jsonb LANGUAGE plpgsql
SET search_path = public AS $$
DECLARE r supplier_import_rows; _job uuid; _brand text; _model text; _name text; _category text; _price numeric; _promo numeric; _errors jsonb := '[]'::jsonb; _warnings jsonb := '[]'::jsonb; _next jsonb; _key text; _summary jsonb;
BEGIN
  PERFORM require_admin();
  IF jsonb_typeof(_proposed) <> 'object' THEN RAISE EXCEPTION 'Corrected row data is invalid'; END IF;
  SELECT job_id INTO _job FROM supplier_import_rows WHERE id = _row;
  PERFORM 1 FROM supplier_import_jobs WHERE id = _job AND status IN ('staging','review') FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Import is not open for review'; END IF;
  SELECT * INTO r FROM supplier_import_rows WHERE id = _row FOR UPDATE;
  IF r.id IS NULL THEN RAISE EXCEPTION 'Import row not found'; END IF;
  IF r.updated_at IS DISTINCT FROM _expected_updated_at THEN RAISE EXCEPTION 'This import row was changed by another administrator. Reload it before saving.' USING ERRCODE = '40001'; END IF;
  _brand := trim(COALESCE(_proposed->>'brand', '')); _model := trim(COALESCE(_proposed->>'model', ''));
  _category := trim(COALESCE(_proposed->>'category', '')); _name := trim(COALESCE(_proposed->>'name', ''));
  _price := NULLIF(_proposed->>'purchase_price', '')::numeric; _promo := NULLIF(_proposed->>'promo_price', '')::numeric;
  IF _brand = '' THEN _errors := _errors || '["Brand is missing"]'::jsonb; END IF;
  IF _model = '' THEN _errors := _errors || '["Model is missing"]'::jsonb; END IF;
  IF _price IS NULL OR _price <= 0 THEN _errors := _errors || '["Purchase price is missing or invalid"]'::jsonb; END IF;
  IF _promo IS NOT NULL AND _price IS NOT NULL AND _promo >= _price THEN _warnings := _warnings || '["Promotional price is not lower than the regular price"]'::jsonb; END IF;
  IF COALESCE(_proposed->>'url', '') = '' THEN _warnings := _warnings || '["No product link"]'::jsonb; END IF;
  IF _name = '' THEN _name := trim(concat_ws(' ', NULLIF(_category, ''), NULLIF(_brand, ''), NULLIF(_model, ''))); END IF;
  _key := CASE WHEN _brand = '' OR _model = '' THEN '' ELSE regexp_replace(lower(_brand), '[^[:alnum:]]+', '', 'g') || '|' || regexp_replace(lower(_model), '[^[:alnum:]]+', '', 'g') END;
  _next := r.proposed || jsonb_build_object('external_id', COALESCE(_proposed->>'external_id', ''), 'sku', COALESCE(_proposed->>'sku', ''), 'barcode', COALESCE(_proposed->>'barcode', ''), 'name', _name, 'brand', _brand, 'model', _model, 'category', _category, 'purchase_price', _price, 'promo_price', _promo, 'currency', COALESCE(NULLIF(_proposed->>'currency', ''), r.proposed->>'currency', 'GEL'), 'stock', COALESCE(_proposed->>'stock', ''), 'specs', COALESCE(_proposed->>'specs', ''), 'url', COALESCE(_proposed->>'url', ''), 'image', COALESCE(_proposed->>'image', ''), 'warnings', _warnings);
  INSERT INTO supplier_import_row_corrections(job_id, row_id, sheet, row_number, before, after, errors, created_by) VALUES (_job, _row, r.sheet, r.row_number, r.proposed, _next, _errors, auth.uid());
  UPDATE supplier_import_rows SET proposed = _next, errors = _errors, match_key = _key, decision = 'pending', updated_at = now() WHERE id = _row;
  _summary := classify_import_job(_job);
  INSERT INTO activity_logs(actor, action, entity, entity_id, details) VALUES (auth.uid(), 'import_row_corrected', 'supplier_import_job', _job, jsonb_build_object('row_id', _row, 'sheet', r.sheet, 'row_number', r.row_number, 'errors', _errors));
  RETURN jsonb_build_object('summary', _summary, 'errors', _errors);
END $$;

REVOKE ALL ON FUNCTION public.begin_import_staging(uuid,uuid,integer,integer), public.stage_import_rows(uuid,uuid,jsonb), public.decide_import_rows(uuid,uuid[],text,text), public.correct_import_row(uuid,timestamptz,jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.begin_import_staging(uuid,uuid,integer,integer), public.stage_import_rows(uuid,uuid,jsonb), public.decide_import_rows(uuid,uuid[],text,text), public.correct_import_row(uuid,timestamptz,jsonb) TO authenticated, service_role;