ALTER TABLE public.supplier_import_jobs ADD COLUMN staged_rows integer NOT NULL DEFAULT 0;
ALTER FUNCTION public.classify_import_job(uuid) RENAME TO classify_import_job_base;
REVOKE EXECUTE ON FUNCTION public.classify_import_job_base(uuid) FROM public, anon;

CREATE OR REPLACE FUNCTION public.classify_import_job(_job uuid) RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
DECLARE _total integer; _staged integer; _status text; _supplier uuid; _summary jsonb;
BEGIN
  PERFORM public.require_admin();
  SELECT total_rows, status, supplier_id INTO _total, _status, _supplier FROM supplier_import_jobs WHERE id = _job FOR UPDATE;
  IF _status IS NULL OR _status NOT IN ('staging','review') THEN RAISE EXCEPTION 'Import is not open for review'; END IF;
  SELECT count(*) INTO _staged FROM supplier_import_rows WHERE job_id = _job AND classification <> 'missing';
  UPDATE supplier_import_jobs SET staged_rows = _staged WHERE id = _job;
  IF _staged <> _total THEN
    RAISE EXCEPTION 'Import is incomplete: not every row was received. Upload the same file again to resume.';
  END IF;
  PERFORM public.classify_import_job_base(_job);
  -- Identifier conflict: different identifiers of one row point at different existing supplier products.
  UPDATE supplier_import_rows r SET classification = 'uncertain', supplier_product_id = NULL, master_product_id = NULL
  WHERE r.job_id = _job AND r.classification IN ('changed','unchanged','new') AND (
    SELECT count(DISTINCT s.id) FROM supplier_products s WHERE s.supplier_id = _supplier AND (
      (r.incoming->>'external_id' <> '' AND s.external_id = r.incoming->>'external_id') OR
      (r.incoming->>'barcode' <> '' AND s.barcode = r.incoming->>'barcode') OR
      (r.incoming->>'sku' <> '' AND s.sku = r.incoming->>'sku'))) > 1;
  -- Same identifier used by two different products within one file.
  UPDATE supplier_import_rows r SET classification = 'duplicate', decision = CASE WHEN r.decision = 'pending' THEN 'excluded' ELSE r.decision END
  WHERE r.job_id = _job AND r.classification NOT IN ('invalid','missing','duplicate') AND EXISTS (
    SELECT 1 FROM supplier_import_rows o WHERE o.job_id = _job AND o.id <> r.id AND o.classification NOT IN ('invalid','missing') AND o.match_key <> r.match_key
      AND (o.sheet, o.row_number) < (r.sheet, r.row_number) AND (
        (r.incoming->>'external_id' <> '' AND o.incoming->>'external_id' = r.incoming->>'external_id') OR
        (r.incoming->>'barcode' <> '' AND o.incoming->>'barcode' = r.incoming->>'barcode') OR
        (r.incoming->>'sku' <> '' AND o.incoming->>'sku' = r.incoming->>'sku')));
  SELECT jsonb_object_agg(classification, n) INTO _summary FROM (SELECT classification, count(*) n FROM supplier_import_rows WHERE job_id = _job GROUP BY 1) x;
  UPDATE supplier_import_jobs SET summary = COALESCE(_summary, '{}'::jsonb) WHERE id = _job;
  RETURN COALESCE(_summary, '{}'::jsonb);
END $$;