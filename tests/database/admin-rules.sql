-- Isolated database only; authenticate as the isolated administrator before running.
BEGIN;
SET LOCAL ROLE authenticated;
DO $$
DECLARE supplier uuid; job uuid; row_id uuid; product uuid; image1 uuid; image2 uuid; classification text; blocked boolean:=false;
BEGIN
 INSERT INTO public.suppliers(legal_name) VALUES('Isolated QA') RETURNING id INTO supplier;
 INSERT INTO public.supplier_products(supplier_id,match_key,external_id,barcode,brand,model,purchase_price) VALUES(supplier,'qa|1','one','barcode-one','QA','1',80),(supplier,'qa|2','two','barcode-two','QA','2',90);
 INSERT INTO public.supplier_import_jobs(supplier_id,filename,idempotency_key,total_rows) VALUES(supplier,'qa.csv','isolated-qa',2) RETURNING id INTO job;
 INSERT INTO public.supplier_import_rows(job_id,row_number,sheet,match_key,incoming,proposed) VALUES(job,1,'Sheet1','qa|1','{"external_id":"one","barcode":"barcode-two","brand":"QA","model":"1","purchase_price":80,"name":"QA 1"}','{"brand":"QA","model":"1","purchase_price":80,"name":"QA 1"}') RETURNING id INTO row_id;
 BEGIN PERFORM public.classify_import_job(job); EXCEPTION WHEN OTHERS THEN IF SQLERRM LIKE 'Import is incomplete:%' THEN blocked:=true; ELSE RAISE; END IF; END;
 IF NOT blocked THEN RAISE EXCEPTION 'Incomplete import was accepted'; END IF;
 INSERT INTO public.supplier_import_rows(job_id,row_number,sheet,match_key,incoming,proposed) VALUES(job,2,'Sheet1','qa|3','{"external_id":"three","brand":"QA","model":"3","purchase_price":100,"name":"QA 3"}','{"brand":"QA","model":"3","purchase_price":100,"name":"QA 3"}');
 PERFORM public.classify_import_job(job);
 SELECT r.classification INTO classification FROM public.supplier_import_rows r WHERE r.id=row_id;
 IF classification <> 'uncertain' THEN RAISE EXCEPTION 'Conflicting identifiers were not flagged: %',classification; END IF;
 RAISE NOTICE 'PASS: incomplete import rejected; complete retry accepted; identifier conflict flagged';
 INSERT INTO public.products(brand,model,match_key,title,retail_price) VALUES('QA','images','qa|images','QA images',100) RETURNING id INTO product;
 INSERT INTO public.product_images(product_id,storage_path,thumb_path,position) VALUES(product,'qa/1.webp','qa/1-thumb.webp',0) RETURNING id INTO image1;
 INSERT INTO public.product_images(product_id,storage_path,thumb_path,position) VALUES(product,'qa/2.webp','qa/2-thumb.webp',1) RETURNING id INTO image2;
 PERFORM public.set_primary_product_image(image2);
 IF NOT EXISTS(SELECT 1 FROM public.product_images WHERE id=image2 AND is_primary) OR (SELECT count(*) FROM public.product_images WHERE product_id=product AND is_primary)<>1 THEN RAISE EXCEPTION 'Primary image selection failed'; END IF;
 UPDATE public.product_images SET active=false,is_primary=false WHERE id=image2;
 IF NOT EXISTS(SELECT 1 FROM public.product_images WHERE id=image1 AND is_primary) THEN RAISE EXCEPTION 'Primary fallback failed'; END IF;
 RAISE NOTICE 'PASS: primary selection and fallback after removal';
 IF public.rule_price(100,'fixed_profit',25,'none')<>125 THEN RAISE EXCEPTION 'Fixed profit failed'; END IF;
 IF public.rule_price(100,'markup',30,'none')<>130 THEN RAISE EXCEPTION 'Markup failed'; END IF;
 IF public.rule_price(80,'target_margin',20,'none')<>100 THEN RAISE EXCEPTION 'Gross margin failed'; END IF;
 INSERT INTO public.pricing_proposals(product_id,total_cost,current_price,proposed_price) VALUES(product,80,90,100) RETURNING id INTO row_id;
 blocked:=false;
 BEGIN PERFORM public.decide_pricing_proposals(ARRAY[row_id],true); EXCEPTION WHEN OTHERS THEN IF SQLERRM LIKE 'Product prices changed%' THEN blocked:=true; ELSE RAISE; END IF; END;
 IF NOT blocked THEN RAISE EXCEPTION 'Stale price approval accepted'; END IF;
 RAISE NOTICE 'PASS: fixed profit, markup, target margin; stale price approval rejected';
END $$;
ROLLBACK;
