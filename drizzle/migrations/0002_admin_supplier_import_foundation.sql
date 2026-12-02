CREATE TABLE public.suppliers (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), legal_name text NOT NULL, commercial_name text NOT NULL DEFAULT '', identification_number text NOT NULL DEFAULT '', contact_person text NOT NULL DEFAULT '', email text NOT NULL DEFAULT '', phone text NOT NULL DEFAULT '', website text NOT NULL DEFAULT '', default_currency text NOT NULL DEFAULT 'GEL', payment_terms text NOT NULL DEFAULT '', delivery_terms text NOT NULL DEFAULT '', notes text NOT NULL DEFAULT '', active boolean NOT NULL DEFAULT true, import_method text NOT NULL DEFAULT 'file' CHECK (import_method IN ('file','api')), last_import_at timestamptz, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE public.products (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), brand text NOT NULL, model text NOT NULL, match_key text NOT NULL UNIQUE, title text NOT NULL, specs text NOT NULL DEFAULT '', category_id uuid REFERENCES public.categories(id), image_url text NOT NULL DEFAULT '', translations jsonb NOT NULL DEFAULT '{}'::jsonb, retail_price numeric(12,2), promo_price numeric(12,2), corporate_price numeric(12,2), additional_costs numeric(12,2) NOT NULL DEFAULT 0, preferred_supplier_id uuid REFERENCES public.suppliers(id), store_product_id uuid UNIQUE REFERENCES public.store_products(id), status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','published','archived')), created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE public.supplier_import_templates (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), supplier_id uuid NOT NULL REFERENCES public.suppliers(id) ON DELETE CASCADE, version integer NOT NULL, mapping jsonb NOT NULL, header_signature text NOT NULL DEFAULT '', created_by uuid, created_at timestamptz NOT NULL DEFAULT now(), UNIQUE (supplier_id, version));
CREATE TABLE public.supplier_import_jobs (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), supplier_id uuid NOT NULL REFERENCES public.suppliers(id), template_id uuid REFERENCES public.supplier_import_templates(id), filename text NOT NULL, idempotency_key text NOT NULL UNIQUE, status text NOT NULL DEFAULT 'staging' CHECK (status IN ('staging','review','committed','cancelled','rolled_back')), sheets_count integer NOT NULL DEFAULT 0, total_rows integer NOT NULL DEFAULT 0, summary jsonb NOT NULL DEFAULT '{}'::jsonb, created_by uuid, committed_by uuid, created_at timestamptz NOT NULL DEFAULT now(), committed_at timestamptz);
CREATE TABLE public.supplier_products (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), supplier_id uuid NOT NULL REFERENCES public.suppliers(id), master_product_id uuid REFERENCES public.products(id), match_key text NOT NULL, external_id text NOT NULL DEFAULT '', sku text NOT NULL DEFAULT '', barcode text NOT NULL DEFAULT '', name text NOT NULL DEFAULT '', brand text NOT NULL DEFAULT '', model text NOT NULL DEFAULT '', category text NOT NULL DEFAULT '', purchase_price numeric(12,2), promo_price numeric(12,2), currency text NOT NULL DEFAULT 'GEL', stock text NOT NULL DEFAULT '', specs text NOT NULL DEFAULT '', source_url text NOT NULL DEFAULT '', raw jsonb NOT NULL DEFAULT '{}'::jsonb, source_sheet text NOT NULL DEFAULT '', source_row integer, last_job_id uuid REFERENCES public.supplier_import_jobs(id), missing_since timestamptz, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(), UNIQUE (supplier_id, match_key));
CREATE TABLE public.supplier_import_rows (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), job_id uuid NOT NULL REFERENCES public.supplier_import_jobs(id) ON DELETE CASCADE, sheet text NOT NULL DEFAULT '', row_number integer, raw jsonb NOT NULL DEFAULT '{}'::jsonb, hyperlinks jsonb NOT NULL DEFAULT '{}'::jsonb, incoming jsonb NOT NULL DEFAULT '{}'::jsonb, proposed jsonb NOT NULL DEFAULT '{}'::jsonb, existing jsonb, match_key text NOT NULL DEFAULT '', classification text NOT NULL DEFAULT 'new' CHECK (classification IN ('new','changed','unchanged','duplicate','uncertain','invalid','missing')), errors jsonb NOT NULL DEFAULT '[]'::jsonb, supplier_product_id uuid REFERENCES public.supplier_products(id), master_product_id uuid REFERENCES public.products(id), baseline_updated_at timestamptz, decision text NOT NULL DEFAULT 'pending' CHECK (decision IN ('pending','approved','rejected','excluded')), created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE public.supplier_import_history (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), job_id uuid NOT NULL REFERENCES public.supplier_import_jobs(id), supplier_product_id uuid, master_product_id uuid, action text NOT NULL, before jsonb, after jsonb, rolled_back_at timestamptz, created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE public.field_ownership (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE, field text NOT NULL, owner text NOT NULL DEFAULT 'manual' CHECK (owner IN ('manual','supplier')), locked boolean NOT NULL DEFAULT true, source text NOT NULL DEFAULT 'administrator', updated_by uuid, updated_at timestamptz NOT NULL DEFAULT now(), UNIQUE (product_id, field));
CREATE TABLE public.activity_logs (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), actor uuid, action text NOT NULL, entity text NOT NULL, entity_id uuid, details jsonb NOT NULL DEFAULT '{}'::jsonb, created_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX supplier_products_master_idx ON public.supplier_products(master_product_id);
CREATE INDEX supplier_products_job_idx ON public.supplier_products(last_job_id);
CREATE INDEX supplier_import_rows_job_idx ON public.supplier_import_rows(job_id, classification);
CREATE INDEX supplier_import_rows_sp_idx ON public.supplier_import_rows(supplier_product_id);
CREATE INDEX supplier_import_rows_mp_idx ON public.supplier_import_rows(master_product_id);
CREATE INDEX supplier_import_jobs_supplier_idx ON public.supplier_import_jobs(supplier_id);
CREATE INDEX supplier_import_jobs_template_idx ON public.supplier_import_jobs(template_id);
CREATE INDEX supplier_import_history_job_idx ON public.supplier_import_history(job_id);
CREATE INDEX products_category_idx ON public.products(category_id);
CREATE INDEX products_supplier_idx ON public.products(preferred_supplier_id);
CREATE INDEX activity_logs_created_idx ON public.activity_logs(created_at DESC);
DO $$ DECLARE t text; BEGIN FOREACH t IN ARRAY ARRAY['suppliers','products','supplier_import_templates','supplier_import_jobs','supplier_products','supplier_import_rows','supplier_import_history','field_ownership','activity_logs'] LOOP
  EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON public.%I TO authenticated', t);
  EXECUTE format('GRANT ALL ON public.%I TO service_role', t);
  EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
  EXECUTE format('CREATE POLICY admin_all ON public.%I FOR ALL TO authenticated USING (public.has_role(auth.uid(), ''admin'')) WITH CHECK (public.has_role(auth.uid(), ''admin''))', t);
END LOOP;
FOREACH t IN ARRAY ARRAY['brands','categories','store_products','product_translations','website_settings'] LOOP
  EXECUTE format('GRANT INSERT, UPDATE, DELETE ON public.%I TO authenticated', t);
  EXECUTE format('CREATE POLICY admin_manage ON public.%I FOR ALL TO authenticated USING (public.has_role(auth.uid(), ''admin'')) WITH CHECK (public.has_role(auth.uid(), ''admin''))', t);
END LOOP; END $$;
UPDATE public.product_translations SET approved = true WHERE product_id IN (SELECT id FROM public.store_products WHERE is_preview);
DROP POLICY translation_public ON public.product_translations;
CREATE POLICY translation_public ON public.product_translations FOR SELECT TO anon, authenticated USING (approved AND EXISTS (SELECT 1 FROM public.store_products p WHERE p.id = product_translations.product_id AND p.status = 'published'));
INSERT INTO public.website_settings(key, value, public) VALUES ('exchange_rates', '{"GEL":1,"USD":2.7,"EUR":2.95}', false) ON CONFLICT (key) DO NOTHING;

CREATE FUNCTION public.require_admin() RETURNS void LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$ BEGIN IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'Administrator permission required' USING ERRCODE = '42501'; END IF; END $$;

CREATE FUNCTION public.classify_import_job(_job uuid) RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
DECLARE _supplier uuid; _summary jsonb;
BEGIN
  PERFORM public.require_admin();
  SELECT supplier_id INTO _supplier FROM supplier_import_jobs WHERE id = _job AND status IN ('staging','review') FOR UPDATE;
  IF _supplier IS NULL THEN RAISE EXCEPTION 'Import is not open for review'; END IF;
  DELETE FROM supplier_import_rows WHERE job_id = _job AND classification = 'missing';
  UPDATE supplier_import_rows r SET classification = 'invalid', supplier_product_id = NULL, master_product_id = NULL, existing = NULL WHERE r.job_id = _job AND jsonb_array_length(r.errors) > 0;
  -- supplier record match: external id, barcode, sku, then normalized brand+model
  UPDATE supplier_import_rows r SET supplier_product_id = sp.id, master_product_id = sp.master_product_id, baseline_updated_at = sp.updated_at,
    existing = jsonb_build_object('name', sp.name, 'brand', sp.brand, 'model', sp.model, 'category', sp.category, 'purchase_price', sp.purchase_price, 'promo_price', sp.promo_price, 'currency', sp.currency, 'stock', sp.stock, 'specs', sp.specs, 'url', sp.source_url)
  FROM LATERAL (SELECT s.* FROM supplier_products s WHERE s.supplier_id = _supplier AND (
      (r.incoming->>'external_id' <> '' AND s.external_id = r.incoming->>'external_id') OR
      (r.incoming->>'barcode' <> '' AND s.barcode = r.incoming->>'barcode') OR
      (r.incoming->>'sku' <> '' AND s.sku = r.incoming->>'sku') OR s.match_key = r.match_key)
    ORDER BY (s.external_id <> '' AND s.external_id = r.incoming->>'external_id') DESC, (s.barcode <> '' AND s.barcode = r.incoming->>'barcode') DESC, (s.sku <> '' AND s.sku = r.incoming->>'sku') DESC LIMIT 1) sp
  WHERE r.job_id = _job AND jsonb_array_length(r.errors) = 0;
  UPDATE supplier_import_rows r SET classification = CASE WHEN
      (r.existing->>'purchase_price')::numeric IS NOT DISTINCT FROM NULLIF(r.proposed->>'purchase_price','')::numeric AND (r.existing->>'promo_price')::numeric IS NOT DISTINCT FROM NULLIF(r.proposed->>'promo_price','')::numeric
      AND r.existing->>'name' = r.proposed->>'name' AND r.existing->>'stock' = r.proposed->>'stock' AND r.existing->>'specs' = r.proposed->>'specs' AND r.existing->>'url' = r.proposed->>'url' AND r.existing->>'category' = r.proposed->>'category'
    THEN 'unchanged' ELSE 'changed' END
  WHERE r.job_id = _job AND r.supplier_product_id IS NOT NULL;
  -- new for this supplier: link to existing master product (another supplier) when exact key matches
  UPDATE supplier_import_rows r SET classification = 'new', existing = NULL, baseline_updated_at = NULL, master_product_id = (SELECT p.id FROM products p WHERE p.match_key = r.match_key)
  WHERE r.job_id = _job AND r.supplier_product_id IS NULL AND jsonb_array_length(r.errors) = 0;
  UPDATE supplier_import_rows r SET classification = 'uncertain', master_product_id = NULL
  WHERE r.job_id = _job AND r.classification = 'new' AND r.master_product_id IS NULL AND length(split_part(r.match_key,'|',2)) >= 4 AND EXISTS (
    SELECT 1 FROM products p WHERE split_part(p.match_key,'|',1) = split_part(r.match_key,'|',1) AND p.match_key <> r.match_key AND length(split_part(p.match_key,'|',2)) >= 4
      AND (starts_with(split_part(p.match_key,'|',2), split_part(r.match_key,'|',2)) OR starts_with(split_part(r.match_key,'|',2), split_part(p.match_key,'|',2))));
  UPDATE supplier_import_rows r SET classification = 'duplicate' WHERE r.job_id = _job AND r.classification <> 'invalid' AND EXISTS (
    SELECT 1 FROM supplier_import_rows o WHERE o.job_id = _job AND o.match_key = r.match_key AND o.classification <> 'invalid' AND (o.sheet, o.row_number) < (r.sheet, r.row_number));
  INSERT INTO supplier_import_rows(job_id, sheet, row_number, match_key, classification, supplier_product_id, master_product_id, baseline_updated_at, existing, proposed, incoming)
  SELECT _job, s.source_sheet, s.source_row, s.match_key, 'missing', s.id, s.master_product_id, s.updated_at,
    jsonb_build_object('name', s.name, 'brand', s.brand, 'model', s.model, 'category', s.category, 'purchase_price', s.purchase_price, 'promo_price', s.promo_price, 'currency', s.currency, 'stock', s.stock, 'specs', s.specs, 'url', s.source_url),
    jsonb_build_object('name', s.name, 'brand', s.brand, 'model', s.model), '{}'::jsonb
  FROM supplier_products s WHERE s.supplier_id = _supplier AND s.missing_since IS NULL AND NOT EXISTS (SELECT 1 FROM supplier_import_rows r WHERE r.job_id = _job AND r.supplier_product_id = s.id);
  UPDATE supplier_import_rows SET decision = 'excluded' WHERE job_id = _job AND classification IN ('invalid','duplicate') AND decision = 'pending';
  SELECT jsonb_object_agg(classification, n) INTO _summary FROM (SELECT classification, count(*) n FROM supplier_import_rows WHERE job_id = _job GROUP BY 1) x;
  UPDATE supplier_import_jobs SET status = 'review', summary = COALESCE(_summary, '{}'::jsonb) WHERE id = _job;
  RETURN COALESCE(_summary, '{}'::jsonb);
END $$;

CREATE FUNCTION public.commit_supplier_import(_job uuid) RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
DECLARE _supplier uuid; r record; _sp uuid; _mp uuid; _before jsonb; _created int := 0; _updated int := 0; _missing int := 0; _unchanged int := 0; _rejected int := 0;
BEGIN
  PERFORM public.require_admin();
  SELECT supplier_id INTO _supplier FROM supplier_import_jobs WHERE id = _job AND status = 'review' FOR UPDATE;
  IF _supplier IS NULL THEN RAISE EXCEPTION 'Import has already been committed or is not ready'; END IF;
  IF EXISTS (SELECT 1 FROM supplier_import_rows r JOIN supplier_products s ON s.id = r.supplier_product_id WHERE r.job_id = _job AND r.decision = 'approved' AND s.updated_at IS DISTINCT FROM r.baseline_updated_at) THEN
    RAISE EXCEPTION 'Supplier records changed after this preview was prepared. Re-run the comparison.' USING ERRCODE = '40001';
  END IF;
  FOR r IN SELECT * FROM supplier_import_rows WHERE job_id = _job AND decision = 'approved' ORDER BY sheet, row_number LOOP
    IF r.classification = 'missing' THEN
      UPDATE supplier_products SET missing_since = now(), updated_at = now(), last_job_id = _job WHERE id = r.supplier_product_id;
      INSERT INTO supplier_import_history(job_id, supplier_product_id, action, before, after) VALUES (_job, r.supplier_product_id, 'marked_missing', r.existing, NULL);
      _missing := _missing + 1; CONTINUE;
    END IF;
    IF r.classification IN ('invalid','duplicate') THEN CONTINUE; END IF;
    IF r.supplier_product_id IS NULL THEN
      _mp := r.master_product_id;
      IF _mp IS NULL THEN
        INSERT INTO products(brand, model, match_key, title, specs, preferred_supplier_id) VALUES (r.proposed->>'brand', r.proposed->>'model', r.match_key, r.proposed->>'name', COALESCE(r.proposed->>'specs',''), _supplier)
        ON CONFLICT (match_key) DO UPDATE SET updated_at = now() RETURNING id INTO _mp;
      END IF;
      INSERT INTO supplier_products(supplier_id, master_product_id, match_key, external_id, sku, barcode, name, brand, model, category, purchase_price, promo_price, currency, stock, specs, source_url, raw, source_sheet, source_row, last_job_id)
      VALUES (_supplier, _mp, r.match_key, COALESCE(r.proposed->>'external_id',''), COALESCE(r.proposed->>'sku',''), COALESCE(r.proposed->>'barcode',''), r.proposed->>'name', r.proposed->>'brand', r.proposed->>'model', COALESCE(r.proposed->>'category',''), NULLIF(r.proposed->>'purchase_price','')::numeric, NULLIF(r.proposed->>'promo_price','')::numeric, COALESCE(NULLIF(r.proposed->>'currency',''),'GEL'), COALESCE(r.proposed->>'stock',''), COALESCE(r.proposed->>'specs',''), COALESCE(r.proposed->>'url',''), r.raw || jsonb_build_object('_links', r.hyperlinks), r.sheet, r.row_number, _job)
      RETURNING id INTO _sp;
      INSERT INTO supplier_import_history(job_id, supplier_product_id, master_product_id, action, before, after) VALUES (_job, _sp, _mp, 'created', NULL, r.proposed);
      _created := _created + 1;
    ELSE
      SELECT to_jsonb(s) INTO _before FROM supplier_products s WHERE s.id = r.supplier_product_id;
      UPDATE supplier_products SET name = r.proposed->>'name', category = COALESCE(r.proposed->>'category',''), purchase_price = NULLIF(r.proposed->>'purchase_price','')::numeric, promo_price = NULLIF(r.proposed->>'promo_price','')::numeric, currency = COALESCE(NULLIF(r.proposed->>'currency',''),'GEL'), stock = COALESCE(r.proposed->>'stock',''), specs = COALESCE(r.proposed->>'specs',''), source_url = COALESCE(r.proposed->>'url',''), raw = r.raw || jsonb_build_object('_links', r.hyperlinks), source_sheet = r.sheet, source_row = r.row_number, missing_since = NULL, last_job_id = _job, updated_at = now()
      WHERE id = r.supplier_product_id;
      -- supplier-owned master fields update only when not locked by an administrator
      UPDATE products p SET title = r.proposed->>'name', updated_at = now() WHERE p.id = r.master_product_id AND p.preferred_supplier_id = _supplier AND NOT EXISTS (SELECT 1 FROM field_ownership f WHERE f.product_id = p.id AND f.field = 'title' AND f.locked);
      UPDATE products p SET specs = COALESCE(r.proposed->>'specs',''), updated_at = now() WHERE p.id = r.master_product_id AND p.preferred_supplier_id = _supplier AND NOT EXISTS (SELECT 1 FROM field_ownership f WHERE f.product_id = p.id AND f.field = 'specs' AND f.locked);
      INSERT INTO supplier_import_history(job_id, supplier_product_id, master_product_id, action, before, after) VALUES (_job, r.supplier_product_id, r.master_product_id, CASE WHEN r.classification = 'unchanged' THEN 'confirmed' ELSE 'updated' END, _before, r.proposed);
      IF r.classification = 'unchanged' THEN _unchanged := _unchanged + 1; ELSE _updated := _updated + 1; END IF;
    END IF;
  END LOOP;
  SELECT count(*) INTO _rejected FROM supplier_import_rows WHERE job_id = _job AND decision IN ('rejected','excluded','pending');
  UPDATE suppliers SET last_import_at = now(), updated_at = now() WHERE id = _supplier;
  UPDATE supplier_import_jobs SET status = 'committed', committed_at = now(), committed_by = auth.uid(), summary = summary || jsonb_build_object('committed', jsonb_build_object('created', _created, 'updated', _updated, 'unchanged', _unchanged, 'missing', _missing, 'not_applied', _rejected)) WHERE id = _job;
  INSERT INTO activity_logs(actor, action, entity, entity_id, details) VALUES (auth.uid(), 'import_committed', 'supplier_import_job', _job, jsonb_build_object('created', _created, 'updated', _updated, 'missing', _missing));
  RETURN jsonb_build_object('created', _created, 'updated', _updated, 'unchanged', _unchanged, 'missing', _missing, 'not_applied', _rejected);
END $$;

CREATE FUNCTION public.rollback_supplier_import(_job uuid) RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
DECLARE h record; _restored int := 0; _skipped int := 0;
BEGIN
  PERFORM public.require_admin();
  PERFORM 1 FROM supplier_import_jobs WHERE id = _job AND status = 'committed' FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Only committed imports can be rolled back'; END IF;
  FOR h IN SELECT * FROM supplier_import_history WHERE job_id = _job AND rolled_back_at IS NULL ORDER BY created_at DESC LOOP
    -- skip records changed by a later import or edit
    IF NOT EXISTS (SELECT 1 FROM supplier_products WHERE id = h.supplier_product_id AND last_job_id = _job) THEN _skipped := _skipped + 1; CONTINUE; END IF;
    IF h.action = 'created' THEN
      UPDATE supplier_products SET missing_since = now(), last_job_id = NULL, updated_at = now() WHERE id = h.supplier_product_id;
    ELSIF h.action = 'marked_missing' THEN
      UPDATE supplier_products SET missing_since = NULL, updated_at = now() WHERE id = h.supplier_product_id;
    ELSIF h.before IS NOT NULL THEN
      UPDATE supplier_products SET name = h.before->>'name', category = h.before->>'category', purchase_price = (h.before->>'purchase_price')::numeric, promo_price = (h.before->>'promo_price')::numeric, currency = h.before->>'currency', stock = h.before->>'stock', specs = h.before->>'specs', source_url = h.before->>'source_url', missing_since = (h.before->>'missing_since')::timestamptz, last_job_id = (h.before->>'last_job_id')::uuid, updated_at = now() WHERE id = h.supplier_product_id;
    END IF;
    UPDATE supplier_import_history SET rolled_back_at = now() WHERE id = h.id; _restored := _restored + 1;
  END LOOP;
  UPDATE supplier_import_jobs SET status = 'rolled_back', summary = summary || jsonb_build_object('rollback', jsonb_build_object('restored', _restored, 'skipped', _skipped)) WHERE id = _job;
  INSERT INTO activity_logs(actor, action, entity, entity_id, details) VALUES (auth.uid(), 'import_rolled_back', 'supplier_import_job', _job, jsonb_build_object('restored', _restored, 'skipped', _skipped));
  RETURN jsonb_build_object('restored', _restored, 'skipped', _skipped);
END $$;

CREATE FUNCTION public.publish_master_product(_product uuid) RETURNS uuid LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
DECLARE p products; _brand uuid; _sp uuid; loc text; tr jsonb;
BEGIN
  PERFORM public.require_admin();
  SELECT * INTO p FROM products WHERE id = _product FOR UPDATE;
  IF p.id IS NULL THEN RAISE EXCEPTION 'Product not found'; END IF;
  IF p.retail_price IS NULL OR p.retail_price <= 0 THEN RAISE EXCEPTION 'Set an approved retail selling price before publishing'; END IF;
  IF p.category_id IS NULL THEN RAISE EXCEPTION 'Choose a category before publishing'; END IF;
  IF p.image_url = '' THEN RAISE EXCEPTION 'Add a product image before publishing'; END IF;
  IF COALESCE((p.translations->'ka'->>'approved')::boolean, false) IS NOT TRUE THEN RAISE EXCEPTION 'Approve the Georgian title and description before publishing'; END IF;
  IF p.promo_price IS NOT NULL AND p.promo_price >= p.retail_price THEN RAISE EXCEPTION 'Promotional price must be lower than the retail price'; END IF;
  INSERT INTO brands(name) VALUES (p.brand) ON CONFLICT (name) DO NOTHING;
  SELECT id INTO _brand FROM brands WHERE name = p.brand;
  IF p.store_product_id IS NULL THEN
    INSERT INTO store_products(brand_id, category_id, slug, sku, model, price, previous_price, image_url, is_preview, status)
    VALUES (_brand, p.category_id, regexp_replace(lower(p.brand || '-' || p.model), '[^a-z0-9]+', '-', 'g') || '-' || substr(p.id::text, 1, 6), 'CET-' || upper(substr(replace(p.id::text,'-',''), 1, 10)), p.model, COALESCE(p.promo_price, p.retail_price), CASE WHEN p.promo_price IS NULL THEN NULL ELSE p.retail_price END, p.image_url, false, 'published')
    RETURNING id INTO _sp;
  ELSE
    _sp := p.store_product_id;
    UPDATE store_products SET brand_id = _brand, category_id = p.category_id, model = p.model, price = COALESCE(p.promo_price, p.retail_price), previous_price = CASE WHEN p.promo_price IS NULL THEN NULL ELSE p.retail_price END, image_url = p.image_url, is_preview = false, status = 'published' WHERE id = _sp;
  END IF;
  FOREACH loc IN ARRAY ARRAY['ka','en','ru'] LOOP
    tr := p.translations->loc;
    IF tr IS NOT NULL AND COALESCE((tr->>'approved')::boolean, false) AND COALESCE(tr->>'title','') <> '' THEN
      INSERT INTO product_translations(product_id, locale, title, description, approved) VALUES (_sp, loc, tr->>'title', COALESCE(tr->>'description',''), true)
      ON CONFLICT (product_id, locale) DO UPDATE SET title = EXCLUDED.title, description = EXCLUDED.description, approved = true;
    ELSE
      DELETE FROM product_translations WHERE product_id = _sp AND locale = loc;
    END IF;
  END LOOP;
  UPDATE products SET store_product_id = _sp, status = 'published', updated_at = now() WHERE id = _product;
  INSERT INTO activity_logs(actor, action, entity, entity_id) VALUES (auth.uid(), 'product_published', 'product', _product);
  RETURN _sp;
END $$;

CREATE FUNCTION public.unpublish_master_product(_product uuid) RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
BEGIN
  PERFORM public.require_admin();
  UPDATE store_products SET status = 'draft' WHERE id = (SELECT store_product_id FROM products WHERE id = _product);
  UPDATE products SET status = 'draft', updated_at = now() WHERE id = _product;
  INSERT INTO activity_logs(actor, action, entity, entity_id) VALUES (auth.uid(), 'product_unpublished', 'product', _product);
END $$;

CREATE FUNCTION public.admin_dashboard_stats() RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY INVOKER SET search_path = public AS $$
BEGIN
  PERFORM public.require_admin();
  RETURN jsonb_build_object(
    'total_products', (SELECT count(*) FROM products),
    'published_products', (SELECT count(*) FROM store_products WHERE status = 'published'),
    'draft_products', (SELECT count(*) FROM products WHERE status = 'draft'),
    'review_rows', (SELECT count(*) FROM supplier_import_rows r JOIN supplier_import_jobs j ON j.id = r.job_id WHERE j.status = 'review' AND r.decision = 'pending'),
    'active_suppliers', (SELECT count(*) FROM suppliers WHERE active),
    'missing_images', (SELECT count(*) FROM products WHERE image_url = ''),
    'missing_translations', (SELECT count(*) FROM products WHERE NOT (COALESCE((translations->'ka'->>'approved')::boolean,false) AND COALESCE((translations->'en'->>'approved')::boolean,false) AND COALESCE((translations->'ru'->>'approved')::boolean,false))),
    'price_changes_30d', (SELECT count(*) FROM supplier_import_history h WHERE h.action = 'updated' AND h.created_at > now() - interval '30 days' AND (h.before->>'purchase_price') IS DISTINCT FROM (h.after->>'purchase_price')),
    'recent_imports', COALESCE((SELECT jsonb_agg(x) FROM (SELECT j.id, j.filename, j.status, j.created_at, s.legal_name AS supplier, j.total_rows FROM supplier_import_jobs j JOIN suppliers s ON s.id = j.supplier_id ORDER BY j.created_at DESC LIMIT 5) x), '[]'::jsonb));
END $$;

REVOKE ALL ON FUNCTION public.require_admin(), public.classify_import_job(uuid), public.commit_supplier_import(uuid), public.rollback_supplier_import(uuid), public.publish_master_product(uuid), public.unpublish_master_product(uuid), public.admin_dashboard_stats() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.require_admin(), public.classify_import_job(uuid), public.commit_supplier_import(uuid), public.rollback_supplier_import(uuid), public.publish_master_product(uuid), public.unpublish_master_product(uuid), public.admin_dashboard_stats() TO authenticated, service_role;