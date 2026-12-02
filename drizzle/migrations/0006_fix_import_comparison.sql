CREATE OR REPLACE FUNCTION public.classify_import_job(_job uuid) RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
DECLARE _supplier uuid; _summary jsonb;
BEGIN
  PERFORM public.require_admin();
  SELECT supplier_id INTO _supplier FROM supplier_import_jobs WHERE id = _job AND status IN ('staging','review') FOR UPDATE;
  IF _supplier IS NULL THEN RAISE EXCEPTION 'Import is not open for review'; END IF;
  DELETE FROM supplier_import_rows WHERE job_id = _job AND classification = 'missing';
  UPDATE supplier_import_rows r SET classification = 'invalid', supplier_product_id = NULL, master_product_id = NULL, existing = NULL WHERE r.job_id = _job AND jsonb_array_length(r.errors) > 0;
  UPDATE supplier_import_rows SET supplier_product_id = NULL, master_product_id = NULL, existing = NULL, baseline_updated_at = NULL, classification = 'new' WHERE job_id = _job AND jsonb_array_length(errors) = 0;
  WITH m AS (SELECT r0.id AS rid, sp.* FROM supplier_import_rows r0 CROSS JOIN LATERAL (SELECT s.* FROM supplier_products s WHERE s.supplier_id = _supplier AND (
      (r0.incoming->>'external_id' <> '' AND s.external_id = r0.incoming->>'external_id') OR
      (r0.incoming->>'barcode' <> '' AND s.barcode = r0.incoming->>'barcode') OR
      (r0.incoming->>'sku' <> '' AND s.sku = r0.incoming->>'sku') OR s.match_key = r0.match_key)
    ORDER BY (s.external_id <> '' AND s.external_id = r0.incoming->>'external_id') DESC, (s.barcode <> '' AND s.barcode = r0.incoming->>'barcode') DESC, (s.sku <> '' AND s.sku = r0.incoming->>'sku') DESC LIMIT 1) sp
    WHERE r0.job_id = _job AND jsonb_array_length(r0.errors) = 0)
  UPDATE supplier_import_rows r SET supplier_product_id = m.id, master_product_id = m.master_product_id, baseline_updated_at = m.updated_at,
    existing = jsonb_build_object('name', m.name, 'brand', m.brand, 'model', m.model, 'category', m.category, 'purchase_price', m.purchase_price, 'promo_price', m.promo_price, 'currency', m.currency, 'stock', m.stock, 'specs', m.specs, 'url', m.source_url)
  FROM m WHERE r.id = m.rid;
  UPDATE supplier_import_rows r SET classification = CASE WHEN
      (r.existing->>'purchase_price')::numeric IS NOT DISTINCT FROM NULLIF(r.proposed->>'purchase_price','')::numeric AND (r.existing->>'promo_price')::numeric IS NOT DISTINCT FROM NULLIF(r.proposed->>'promo_price','')::numeric
      AND r.existing->>'name' IS NOT DISTINCT FROM r.proposed->>'name' AND r.existing->>'stock' IS NOT DISTINCT FROM COALESCE(r.proposed->>'stock','') AND r.existing->>'specs' IS NOT DISTINCT FROM COALESCE(r.proposed->>'specs','') AND r.existing->>'url' IS NOT DISTINCT FROM COALESCE(r.proposed->>'url','') AND r.existing->>'category' IS NOT DISTINCT FROM COALESCE(r.proposed->>'category','')
    THEN 'unchanged' ELSE 'changed' END
  WHERE r.job_id = _job AND r.supplier_product_id IS NOT NULL;
  UPDATE supplier_import_rows r SET master_product_id = (SELECT p.id FROM products p WHERE p.match_key = r.match_key)
  WHERE r.job_id = _job AND r.supplier_product_id IS NULL AND jsonb_array_length(r.errors) = 0;
  UPDATE supplier_import_rows r SET classification = 'uncertain', master_product_id = NULL
  WHERE r.job_id = _job AND r.classification = 'new' AND r.master_product_id IS NULL AND length(split_part(r.match_key,'|',2)) >= 4 AND EXISTS (
    SELECT 1 FROM products p WHERE split_part(p.match_key,'|',1) = split_part(r.match_key,'|',1) AND p.match_key <> r.match_key AND length(split_part(p.match_key,'|',2)) >= 4
      AND (starts_with(split_part(p.match_key,'|',2), split_part(r.match_key,'|',2)) OR starts_with(split_part(r.match_key,'|',2), split_part(p.match_key,'|',2))));
  UPDATE supplier_import_rows r SET classification = 'duplicate' WHERE r.job_id = _job AND r.classification <> 'invalid' AND EXISTS (
    SELECT 1 FROM supplier_import_rows o WHERE o.job_id = _job AND o.match_key = r.match_key AND jsonb_array_length(o.errors) = 0 AND (o.sheet, o.row_number) < (r.sheet, r.row_number));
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