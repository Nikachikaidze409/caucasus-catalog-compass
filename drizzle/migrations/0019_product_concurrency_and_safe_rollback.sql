ALTER TABLE public.supplier_import_history ADD COLUMN supplier_updated_at timestamptz;
ALTER TABLE public.enrichment_suggestions DROP CONSTRAINT enrichment_suggestions_kind_check;
ALTER TABLE public.enrichment_suggestions ADD CONSTRAINT enrichment_suggestions_kind_check CHECK (kind IN ('specs','description','image','category','seo'));

CREATE OR REPLACE FUNCTION public.touch_supplier_product_version() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
BEGIN
  IF NEW IS DISTINCT FROM OLD THEN NEW.updated_at:=now(); END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER supplier_products_version BEFORE UPDATE ON public.supplier_products FOR EACH ROW EXECUTE FUNCTION public.touch_supplier_product_version();

CREATE OR REPLACE FUNCTION public.save_product(_product uuid,_expected_updated_at timestamptz,_data jsonb) RETURNS jsonb LANGUAGE plpgsql SET search_path=public AS $$
DECLARE p products; _title text; _retail numeric; _promo numeric; _corporate numeric; _additional numeric; _category uuid; _supplier uuid; _translations jsonb; _fields text[]:='{}'; _field text; _version timestamptz;
BEGIN
  PERFORM require_admin();
  IF jsonb_typeof(_data)<>'object' THEN RAISE EXCEPTION 'Product data is invalid'; END IF;
  SELECT * INTO p FROM products WHERE id=_product FOR UPDATE;
  IF p.id IS NULL THEN RAISE EXCEPTION 'Product not found'; END IF;
  IF p.updated_at IS DISTINCT FROM _expected_updated_at THEN RAISE EXCEPTION 'This product was changed by another administrator. Reload it before saving.' USING ERRCODE='40001'; END IF;
  _title:=trim(COALESCE(_data->>'title','')); _retail:=NULLIF(_data->>'retail_price','')::numeric; _promo:=NULLIF(_data->>'promo_price','')::numeric; _corporate:=NULLIF(_data->>'corporate_price','')::numeric; _additional:=COALESCE(NULLIF(_data->>'additional_costs','')::numeric,0);
  _category:=NULLIF(_data->>'category_id','')::uuid; _supplier:=NULLIF(_data->>'preferred_supplier_id','')::uuid; _translations:=COALESCE(_data->'translations','{}'::jsonb);
  IF _title='' THEN RAISE EXCEPTION 'Title is required'; END IF;
  IF _retail IS NOT NULL AND _retail<=0 THEN RAISE EXCEPTION 'Selling price must be positive'; END IF;
  IF _additional<0 OR (_promo IS NOT NULL AND _promo<0) OR (_corporate IS NOT NULL AND _corporate<0) THEN RAISE EXCEPTION 'Prices and costs cannot be negative'; END IF;
  IF jsonb_typeof(_translations)<>'object' THEN RAISE EXCEPTION 'Translations are invalid'; END IF;
  IF p.title IS DISTINCT FROM _title THEN _fields:=array_append(_fields,'title'); END IF;
  IF p.specs IS DISTINCT FROM COALESCE(_data->>'specs','') THEN _fields:=array_append(_fields,'specs'); END IF;
  IF p.category_id IS DISTINCT FROM _category THEN _fields:=array_append(_fields,'category'); END IF;
  IF p.retail_price IS DISTINCT FROM _retail THEN _fields:=array_append(_fields,'retail_price'); END IF;
  IF p.promo_price IS DISTINCT FROM _promo THEN _fields:=array_append(_fields,'promo_price'); END IF;
  IF p.corporate_price IS DISTINCT FROM _corporate THEN _fields:=array_append(_fields,'corporate_price'); END IF;
  IF p.additional_costs IS DISTINCT FROM _additional THEN _fields:=array_append(_fields,'additional_costs'); END IF;
  IF p.preferred_supplier_id IS DISTINCT FROM _supplier THEN _fields:=array_append(_fields,'preferred_supplier'); END IF;
  IF p.translations IS DISTINCT FROM _translations THEN _fields:=array_append(_fields,'translations'); END IF;
  UPDATE products SET title=_title,specs=COALESCE(_data->>'specs',''),category_id=_category,retail_price=_retail,promo_price=_promo,corporate_price=_corporate,additional_costs=_additional,preferred_supplier_id=_supplier,translations=_translations,updated_at=now() WHERE id=_product RETURNING updated_at INTO _version;
  FOREACH _field IN ARRAY _fields LOOP
    INSERT INTO field_ownership(product_id,field,owner,locked,source,updated_by,updated_at) VALUES(_product,_field,'manual',true,'administrator',auth.uid(),now()) ON CONFLICT(product_id,field) DO UPDATE SET owner='manual',locked=true,source='administrator',updated_by=auth.uid(),updated_at=now();
  END LOOP;
  INSERT INTO activity_logs(actor,action,entity,entity_id,details) VALUES(auth.uid(),'product_saved','product',_product,jsonb_build_object('locked_fields',_fields));
  RETURN jsonb_build_object('id',_product,'updated_at',_version,'locked_fields',_fields);
END $$;

CREATE OR REPLACE FUNCTION public.save_product_translations(_product uuid,_expected_updated_at timestamptz,_translations jsonb,_lock boolean DEFAULT true) RETURNS jsonb LANGUAGE plpgsql SET search_path=public AS $$
DECLARE _version timestamptz;
BEGIN
  PERFORM require_admin();
  IF jsonb_typeof(_translations)<>'object' THEN RAISE EXCEPTION 'Translations are invalid'; END IF;
  PERFORM 1 FROM products WHERE id=_product FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Product not found'; END IF;
  IF EXISTS(SELECT 1 FROM products WHERE id=_product AND updated_at IS DISTINCT FROM _expected_updated_at) THEN RAISE EXCEPTION 'This product was changed by another administrator. Reload it before saving.' USING ERRCODE='40001'; END IF;
  UPDATE products SET translations=_translations,updated_at=now() WHERE id=_product RETURNING updated_at INTO _version;
  IF _lock THEN INSERT INTO field_ownership(product_id,field,owner,locked,source,updated_by,updated_at) VALUES(_product,'translations','manual',true,'administrator',auth.uid(),now()) ON CONFLICT(product_id,field) DO UPDATE SET owner='manual',locked=true,source='administrator',updated_by=auth.uid(),updated_at=now(); END IF;
  RETURN jsonb_build_object('id',_product,'updated_at',_version);
END $$;

CREATE OR REPLACE FUNCTION public.apply_ai_translation(_product uuid,_locale text,_title text,_description text) RETURNS jsonb LANGUAGE plpgsql SET search_path=public AS $$
DECLARE p products; _current jsonb; _next jsonb; _version timestamptz;
BEGIN
  PERFORM require_admin();
  IF _locale NOT IN ('ka','en','ru') THEN RAISE EXCEPTION 'Unknown translation language'; END IF;
  SELECT * INTO p FROM products WHERE id=_product FOR UPDATE;
  IF p.id IS NULL THEN RAISE EXCEPTION 'Product not found'; END IF;
  _current:=COALESCE(p.translations->_locale,'{}'::jsonb);
  IF COALESCE((_current->>'approved')::boolean,false) THEN RETURN jsonb_build_object('status','skipped','reason','approved_translation'); END IF;
  _next:=_current||jsonb_build_object('title',_title,'description',_description,'approved',false);
  UPDATE products SET translations=jsonb_set(p.translations,ARRAY[_locale],_next,true),updated_at=now() WHERE id=p.id RETURNING updated_at INTO _version;
  RETURN jsonb_build_object('status','completed','updated_at',_version);
END $$;

CREATE OR REPLACE FUNCTION public.decide_enrichment_suggestion(_suggestion uuid,_approve boolean) RETURNS jsonb LANGUAGE plpgsql SET search_path=public AS $$
DECLARE s enrichment_suggestions; p products; f record; _added text; _tr jsonb; _category uuid;
BEGIN
  PERFORM require_admin();
  SELECT * INTO s FROM enrichment_suggestions WHERE id=_suggestion FOR UPDATE;
  IF s.id IS NULL OR s.status<>'pending' THEN RAISE EXCEPTION 'Suggestion not found'; END IF;
  IF NOT _approve THEN
    UPDATE enrichment_suggestions SET status='rejected',decided_by=auth.uid(),decided_at=now() WHERE id=s.id;
    RETURN jsonb_build_object('status','rejected');
  END IF;
  IF s.kind='image' THEN RAISE EXCEPTION 'Image suggestions require validated storage upload'; END IF;
  SELECT * INTO p FROM products WHERE id=s.product_id FOR UPDATE;
  IF p.id IS NULL THEN RAISE EXCEPTION 'Product not found'; END IF;
  IF s.kind='specs' THEN
    _added:='';
    FOR f IN SELECT name,value FROM jsonb_to_recordset(s.value) AS x(name text,value text) LOOP
      IF position(f.name||': '||f.value IN p.specs)=0 THEN _added:=_added||CASE WHEN _added='' THEN '' ELSE E'\n' END||f.name||': '||f.value; END IF;
    END LOOP;
    UPDATE products SET specs=concat_ws(E'\n',NULLIF(trim(p.specs),''),NULLIF(_added,'')),updated_at=now() WHERE id=p.id;
    INSERT INTO field_ownership(product_id,field,owner,locked,source,updated_by,updated_at) VALUES(p.id,'specs','manual',true,'enrichment',auth.uid(),now()) ON CONFLICT(product_id,field) DO UPDATE SET locked=true,owner='manual',source='enrichment',updated_by=auth.uid(),updated_at=now();
  ELSIF s.kind='description' THEN
    IF s.locale NOT IN ('ka','en','ru') THEN RAISE EXCEPTION 'Unknown translation language'; END IF;
    _tr:=COALESCE(p.translations->s.locale,'{}'::jsonb)||jsonb_build_object('title',CASE WHEN COALESCE(p.translations->s.locale->>'title','')='' THEN p.title ELSE p.translations->s.locale->>'title' END,'description',s.value->>0,'approved',false);
    UPDATE products SET translations=jsonb_set(p.translations,ARRAY[s.locale],_tr,true),updated_at=now() WHERE id=p.id;
  ELSIF s.kind='seo' THEN
    IF s.locale NOT IN ('ka','en','ru') THEN RAISE EXCEPTION 'Unknown translation language'; END IF;
    _tr:=COALESCE(p.translations->s.locale,'{}'::jsonb)||jsonb_build_object('seo_title',COALESCE(s.value->>'seo_title',''),'seo_description',COALESCE(s.value->>'seo_description',''));
    UPDATE products SET translations=jsonb_set(p.translations,ARRAY[s.locale],_tr,true),updated_at=now() WHERE id=p.id;
  ELSIF s.kind='category' THEN
    _category:=(s.value->>'category_id')::uuid;
    IF NOT EXISTS(SELECT 1 FROM categories WHERE id=_category) THEN RAISE EXCEPTION 'Category not found'; END IF;
    UPDATE products SET category_id=_category,updated_at=now() WHERE id=p.id;
    INSERT INTO field_ownership(product_id,field,owner,locked,source,updated_by,updated_at) VALUES(p.id,'category','manual',true,'enrichment',auth.uid(),now()) ON CONFLICT(product_id,field) DO UPDATE SET locked=true,owner='manual',source='enrichment',updated_by=auth.uid(),updated_at=now();
  ELSE RAISE EXCEPTION 'Unknown suggestion type'; END IF;
  UPDATE enrichment_suggestions SET status='approved',decided_by=auth.uid(),decided_at=now() WHERE id=s.id;
  INSERT INTO activity_logs(actor,action,entity,entity_id,details) VALUES(auth.uid(),'enrichment_approved','enrichment_suggestion',s.id,jsonb_build_object('product_id',p.id,'kind',s.kind,'locale',s.locale));
  RETURN jsonb_build_object('status','approved');
END $$;

CREATE OR REPLACE FUNCTION public.approve_enrichment_image(_suggestion uuid,_storage_path text,_thumb_path text,_width integer,_height integer,_source_url text) RETURNS jsonb LANGUAGE plpgsql SET search_path=public AS $$
DECLARE s enrichment_suggestions; _id uuid; _position integer;
BEGIN
  PERFORM require_admin();
  SELECT * INTO s FROM enrichment_suggestions WHERE id=_suggestion AND kind='image' FOR UPDATE;
  IF s.id IS NULL OR s.status<>'pending' THEN RAISE EXCEPTION 'Suggestion not found'; END IF;
  PERFORM 1 FROM products WHERE id=s.product_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Product not found'; END IF;
  IF _storage_path='' OR _thumb_path='' OR _width<=0 OR _height<=0 THEN RAISE EXCEPTION 'Validated image data is required'; END IF;
  SELECT count(*) INTO _position FROM product_images WHERE product_id=s.product_id AND active;
  IF _position>=20 THEN RAISE EXCEPTION 'A product can have at most 20 images'; END IF;
  INSERT INTO product_images(product_id,storage_path,thumb_path,width,height,position,source,source_url,created_by) VALUES(s.product_id,_storage_path,_thumb_path,_width,_height,_position,'enrichment',_source_url,auth.uid()) RETURNING id INTO _id;
  UPDATE enrichment_suggestions SET status='approved',decided_by=auth.uid(),decided_at=now() WHERE id=s.id;
  INSERT INTO activity_logs(actor,action,entity,entity_id,details) VALUES(auth.uid(),'enrichment_image_approved','product_image',_id,jsonb_build_object('product_id',s.product_id));
  RETURN jsonb_build_object('status','approved','image_id',_id);
END $$;

CREATE OR REPLACE FUNCTION public.commit_supplier_import(_job uuid) RETURNS jsonb LANGUAGE plpgsql SET search_path=public AS $$
DECLARE _supplier uuid; r record; _sp uuid; _mp uuid; _before jsonb; _version timestamptz; _created int:=0; _updated int:=0; _missing int:=0; _unchanged int:=0; _rejected int:=0;
BEGIN
  PERFORM require_admin();
  SELECT supplier_id INTO _supplier FROM supplier_import_jobs WHERE id=_job AND status='review' FOR UPDATE;
  IF _supplier IS NULL THEN RAISE EXCEPTION 'Import has already been committed or is not ready'; END IF;
  IF EXISTS(SELECT 1 FROM supplier_import_rows ir JOIN supplier_products sx ON sx.id=ir.supplier_product_id WHERE ir.job_id=_job AND ir.decision='approved' AND sx.updated_at IS DISTINCT FROM ir.baseline_updated_at) THEN RAISE EXCEPTION 'Supplier records changed after this preview was prepared. Re-run the comparison.' USING ERRCODE='40001'; END IF;
  FOR r IN SELECT * FROM supplier_import_rows WHERE job_id=_job AND decision='approved' ORDER BY sheet,row_number LOOP
    IF r.classification='missing' THEN
      UPDATE supplier_products SET missing_since=now(),updated_at=now(),last_job_id=_job WHERE id=r.supplier_product_id RETURNING updated_at INTO _version;
      INSERT INTO supplier_import_history(job_id,supplier_product_id,action,before,after,supplier_updated_at) VALUES(_job,r.supplier_product_id,'marked_missing',r.existing,NULL,_version);
      _missing:=_missing+1; CONTINUE;
    END IF;
    IF r.classification IN ('invalid','duplicate') THEN CONTINUE; END IF;
    IF r.supplier_product_id IS NULL THEN
      _mp:=r.master_product_id;
      IF _mp IS NULL THEN INSERT INTO products(brand,model,match_key,title,specs,preferred_supplier_id) VALUES(r.proposed->>'brand',r.proposed->>'model',r.match_key,r.proposed->>'name',COALESCE(r.proposed->>'specs',''),_supplier) ON CONFLICT(match_key) DO UPDATE SET updated_at=now() RETURNING id INTO _mp; END IF;
      INSERT INTO supplier_products(supplier_id,master_product_id,match_key,external_id,sku,barcode,name,brand,model,category,purchase_price,promo_price,currency,stock,specs,source_url,raw,source_sheet,source_row,last_job_id)
      VALUES(_supplier,_mp,r.match_key,COALESCE(r.proposed->>'external_id',''),COALESCE(r.proposed->>'sku',''),COALESCE(r.proposed->>'barcode',''),r.proposed->>'name',r.proposed->>'brand',r.proposed->>'model',COALESCE(r.proposed->>'category',''),NULLIF(r.proposed->>'purchase_price','')::numeric,NULLIF(r.proposed->>'promo_price','')::numeric,COALESCE(NULLIF(r.proposed->>'currency',''),'GEL'),COALESCE(r.proposed->>'stock',''),COALESCE(r.proposed->>'specs',''),COALESCE(r.proposed->>'url',''),r.raw||jsonb_build_object('_links',r.hyperlinks),r.sheet,r.row_number,_job) RETURNING id,updated_at INTO _sp,_version;
      INSERT INTO supplier_import_history(job_id,supplier_product_id,master_product_id,action,before,after,supplier_updated_at) VALUES(_job,_sp,_mp,'created',NULL,r.proposed,_version);
      _created:=_created+1;
    ELSE
      SELECT to_jsonb(s) INTO _before FROM supplier_products s WHERE s.id=r.supplier_product_id;
      UPDATE supplier_products SET name=r.proposed->>'name',category=COALESCE(r.proposed->>'category',''),purchase_price=NULLIF(r.proposed->>'purchase_price','')::numeric,promo_price=NULLIF(r.proposed->>'promo_price','')::numeric,currency=COALESCE(NULLIF(r.proposed->>'currency',''),'GEL'),stock=COALESCE(r.proposed->>'stock',''),specs=COALESCE(r.proposed->>'specs',''),source_url=COALESCE(r.proposed->>'url',''),raw=r.raw||jsonb_build_object('_links',r.hyperlinks),source_sheet=r.sheet,source_row=r.row_number,missing_since=NULL,last_job_id=_job,updated_at=now() WHERE id=r.supplier_product_id RETURNING updated_at INTO _version;
      UPDATE products p SET title=r.proposed->>'name',updated_at=now() WHERE p.id=r.master_product_id AND p.preferred_supplier_id=_supplier AND NOT EXISTS(SELECT 1 FROM field_ownership f WHERE f.product_id=p.id AND f.field='title' AND f.locked);
      UPDATE products p SET specs=COALESCE(r.proposed->>'specs',''),updated_at=now() WHERE p.id=r.master_product_id AND p.preferred_supplier_id=_supplier AND NOT EXISTS(SELECT 1 FROM field_ownership f WHERE f.product_id=p.id AND f.field='specs' AND f.locked);
      INSERT INTO supplier_import_history(job_id,supplier_product_id,master_product_id,action,before,after,supplier_updated_at) VALUES(_job,r.supplier_product_id,r.master_product_id,CASE WHEN r.classification='unchanged' THEN 'confirmed' ELSE 'updated' END,_before,r.proposed,_version);
      IF r.classification='unchanged' THEN _unchanged:=_unchanged+1; ELSE _updated:=_updated+1; END IF;
    END IF;
  END LOOP;
  SELECT count(*) INTO _rejected FROM supplier_import_rows WHERE job_id=_job AND decision IN ('rejected','excluded','pending');
  UPDATE suppliers SET last_import_at=now(),updated_at=now() WHERE id=_supplier;
  UPDATE supplier_import_jobs SET status='committed',committed_at=now(),committed_by=auth.uid(),summary=summary||jsonb_build_object('committed',jsonb_build_object('created',_created,'updated',_updated,'unchanged',_unchanged,'missing',_missing,'not_applied',_rejected)) WHERE id=_job;
  INSERT INTO activity_logs(actor,action,entity,entity_id,details) VALUES(auth.uid(),'import_committed','supplier_import_job',_job,jsonb_build_object('created',_created,'updated',_updated,'missing',_missing));
  RETURN jsonb_build_object('created',_created,'updated',_updated,'unchanged',_unchanged,'missing',_missing,'not_applied',_rejected);
END $$;

CREATE OR REPLACE FUNCTION public.rollback_supplier_import(_job uuid) RETURNS jsonb LANGUAGE plpgsql SET search_path=public AS $$
DECLARE h record; current supplier_products; _restored int:=0; _skipped int:=0;
BEGIN
  PERFORM require_admin();
  PERFORM 1 FROM supplier_import_jobs WHERE id=_job AND status='committed' FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Only committed imports can be rolled back'; END IF;
  FOR h IN SELECT * FROM supplier_import_history WHERE job_id=_job AND rolled_back_at IS NULL ORDER BY created_at DESC LOOP
    SELECT * INTO current FROM supplier_products WHERE id=h.supplier_product_id FOR UPDATE;
    IF current.id IS NULL OR current.last_job_id IS DISTINCT FROM _job OR (h.supplier_updated_at IS NOT NULL AND current.updated_at IS DISTINCT FROM h.supplier_updated_at) THEN _skipped:=_skipped+1; CONTINUE; END IF;
    IF h.action='created' THEN UPDATE supplier_products SET missing_since=now(),last_job_id=NULL,updated_at=now() WHERE id=h.supplier_product_id;
    ELSIF h.action='marked_missing' THEN UPDATE supplier_products SET missing_since=NULL,updated_at=now() WHERE id=h.supplier_product_id;
    ELSIF h.before IS NOT NULL THEN UPDATE supplier_products SET name=h.before->>'name',category=h.before->>'category',purchase_price=(h.before->>'purchase_price')::numeric,promo_price=(h.before->>'promo_price')::numeric,currency=h.before->>'currency',stock=h.before->>'stock',specs=h.before->>'specs',source_url=h.before->>'source_url',missing_since=(h.before->>'missing_since')::timestamptz,last_job_id=(h.before->>'last_job_id')::uuid,updated_at=now() WHERE id=h.supplier_product_id; END IF;
    UPDATE supplier_import_history SET rolled_back_at=now() WHERE id=h.id; _restored:=_restored+1;
  END LOOP;
  UPDATE supplier_import_jobs SET status='rolled_back',summary=summary||jsonb_build_object('rollback',jsonb_build_object('restored',_restored,'skipped',_skipped)) WHERE id=_job;
  INSERT INTO activity_logs(actor,action,entity,entity_id,details) VALUES(auth.uid(),'import_rolled_back','supplier_import_job',_job,jsonb_build_object('restored',_restored,'skipped',_skipped));
  RETURN jsonb_build_object('restored',_restored,'skipped',_skipped);
END $$;

REVOKE ALL ON FUNCTION public.save_product(uuid,timestamptz,jsonb),public.save_product_translations(uuid,timestamptz,jsonb,boolean),public.apply_ai_translation(uuid,text,text,text),public.decide_enrichment_suggestion(uuid,boolean),public.approve_enrichment_image(uuid,text,text,integer,integer,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.save_product(uuid,timestamptz,jsonb),public.save_product_translations(uuid,timestamptz,jsonb,boolean),public.apply_ai_translation(uuid,text,text,text),public.decide_enrichment_suggestion(uuid,boolean),public.approve_enrichment_image(uuid,text,text,integer,integer,text) TO authenticated,service_role;