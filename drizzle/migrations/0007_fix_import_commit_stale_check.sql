CREATE OR REPLACE FUNCTION public.commit_supplier_import(_job uuid) RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
DECLARE _supplier uuid; r record; _sp uuid; _mp uuid; _before jsonb; _created int := 0; _updated int := 0; _missing int := 0; _unchanged int := 0; _rejected int := 0;
BEGIN
  PERFORM public.require_admin();
  SELECT supplier_id INTO _supplier FROM supplier_import_jobs WHERE id = _job AND status = 'review' FOR UPDATE;
  IF _supplier IS NULL THEN RAISE EXCEPTION 'Import has already been committed or is not ready'; END IF;
  IF EXISTS (SELECT 1 FROM supplier_import_rows ir JOIN supplier_products sx ON sx.id = ir.supplier_product_id WHERE ir.job_id = _job AND ir.decision = 'approved' AND sx.updated_at IS DISTINCT FROM ir.baseline_updated_at) THEN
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