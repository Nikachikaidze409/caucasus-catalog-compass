-- Run in one transaction that is rolled back. Requires an administrator JWT claim for require_admin().
BEGIN;
DO $$
DECLARE admin uuid := (SELECT user_id FROM public.user_roles WHERE role='admin' LIMIT 1);
 parent uuid; child uuid; supplier uuid; product uuid; product2 uuid; offer uuid; rule_parent uuid; rule_child uuid; proposal uuid; version timestamptz; job uuid; readiness_row uuid; blocked boolean; result jsonb; sp uuid;
BEGIN
 IF admin IS NULL THEN RAISE EXCEPTION 'No administrator available for the isolated test'; END IF;
 PERFORM set_config('request.jwt.claims', json_build_object('sub',admin,'role','authenticated')::text, true);
 INSERT INTO categories(slug,names,icon) VALUES('qa-parent','{"ka":"QA","en":"QA","ru":"QA"}','box') RETURNING id INTO parent;
 INSERT INTO categories(slug,names,icon,parent_id) VALUES('qa-child','{"ka":"QA2","en":"QA2","ru":"QA2"}','box',parent) RETURNING id INTO child;
 INSERT INTO suppliers(legal_name) VALUES('QA readiness') RETURNING id INTO supplier;
 INSERT INTO products(brand,model,match_key,title,category_id,retail_price,preferred_supplier_id) VALUES('QA','R1','qa|r1','QA R1',child,50,supplier) RETURNING id INTO product;
 INSERT INTO products(brand,model,match_key,title,category_id,retail_price,preferred_supplier_id) VALUES('QA','R2','qa|r2','QA R2',child,50,supplier) RETURNING id INTO product2;
 INSERT INTO supplier_products(supplier_id,master_product_id,match_key,brand,model,purchase_price,currency) VALUES(supplier,product,'qa|r1','QA','R1',80,'GEL') RETURNING id INTO offer;
 INSERT INTO supplier_products(supplier_id,master_product_id,match_key,brand,model,purchase_price,currency) VALUES(supplier,product2,'qa|r2','QA','R2',80,'GEL');
 INSERT INTO field_ownership(product_id,field,owner,locked) VALUES(product2,'retail_price','manual',true);
 -- Inheritance and conflict resolution: parent rule applies to child; equal-priority nearer category wins.
 INSERT INTO pricing_rules(name,scope,scope_value,method,value,rounding,priority) VALUES('Parent','category',parent::text,'target_margin',20,'none',5) RETURNING id INTO rule_parent;
 PERFORM calculate_pricing_proposals();
 IF (SELECT proposed_price FROM pricing_proposals WHERE product_id=product AND status='pending')<>100 THEN RAISE EXCEPTION 'Parent category rule was not inherited'; END IF;
 INSERT INTO pricing_rules(name,scope,scope_value,method,value,rounding,priority) VALUES('Child','category',child::text,'fixed_profit',5,'none',5) RETURNING id INTO rule_child;
 PERFORM calculate_pricing_proposals();
 IF (SELECT rule_id FROM pricing_proposals WHERE product_id=product AND status='pending')<>rule_child THEN RAISE EXCEPTION 'Nearest category did not win'; END IF;
 RAISE NOTICE 'PASS pricing inheritance and nearest-category conflict resolution';
 -- Manual price preserved
 PERFORM decide_pricing_proposals(ARRAY(SELECT id FROM pricing_proposals WHERE status='pending' AND product_id IN (product,product2)),true);
 IF (SELECT retail_price FROM products WHERE id=product2)<>50 THEN RAISE EXCEPTION 'Manual price was overwritten'; END IF;
 IF (SELECT retail_price FROM products WHERE id=product)<>85 THEN RAISE EXCEPTION 'Automated price not applied'; END IF;
 RAISE NOTICE 'PASS manual price preserved during approval';
 -- Stale supplier cost blocks approval
 UPDATE products SET retail_price=70 WHERE id=product;
 PERFORM calculate_pricing_proposals();
 IF NOT EXISTS(SELECT 1 FROM pricing_proposals WHERE status='pending' AND product_id=product) THEN RAISE EXCEPTION 'No proposal to test'; END IF;
 UPDATE supplier_products SET purchase_price=90 WHERE id=offer;
 blocked:=false;
 BEGIN PERFORM decide_pricing_proposals(ARRAY(SELECT id FROM pricing_proposals WHERE status='pending' AND product_id=product),true); EXCEPTION WHEN OTHERS THEN blocked := SQLERRM LIKE 'Product, supplier cost%'; END;
 IF NOT blocked THEN RAISE EXCEPTION 'Stale supplier cost approval accepted'; END IF;
 RAISE NOTICE 'PASS concurrent cost change blocks price approval';
 -- Concurrent product edit
 SELECT updated_at INTO version FROM products WHERE id=product;
 PERFORM save_product(product,version,jsonb_build_object('title','Admin A','translations','{}'::jsonb,'additional_costs',0,'retail_price',85));
 blocked:=false;
 BEGIN PERFORM save_product(product,version,jsonb_build_object('title','Admin B','translations','{}'::jsonb,'additional_costs',0,'retail_price',85)); EXCEPTION WHEN OTHERS THEN blocked := SQLERRM LIKE 'This product was changed%'; END;
 IF NOT blocked OR (SELECT title FROM products WHERE id=product)<>'Admin A' THEN RAISE EXCEPTION 'Stale product save accepted'; END IF;
 RAISE NOTICE 'PASS simultaneous product edits: second stale save rejected';
 -- Import correction and rollback preserving later edits
 INSERT INTO supplier_import_jobs(supplier_id,filename,idempotency_key,total_rows) VALUES(supplier,'qa.xlsx','qa-ready',1) RETURNING id INTO job;
 INSERT INTO supplier_import_rows(job_id,sheet,row_number,stage_key,match_key,incoming,proposed,errors) VALUES(job,'TV',28,'TV:28','qa|r9','{"brand":"QA","model":"R9","promo_price":744}','{"brand":"QA","model":"R9","promo_price":744,"name":"QA R9"}','["Purchase price is missing or invalid"]') RETURNING id INTO readiness_row;
 PERFORM classify_import_job(job);
 SELECT updated_at INTO version FROM supplier_import_rows WHERE id=readiness_row;
 PERFORM correct_import_row(readiness_row,version,'{"brand":"QA","model":"R9","purchase_price":800,"promo_price":744,"name":"QA R9"}');
 IF (SELECT classification FROM supplier_import_rows WHERE id=readiness_row)<>'new' OR (SELECT incoming->>'purchase_price' FROM supplier_import_rows WHERE id=readiness_row) IS NOT NULL OR NOT EXISTS(SELECT 1 FROM supplier_import_row_corrections WHERE supplier_import_row_corrections.row_id=readiness_row) THEN RAISE EXCEPTION 'Correction/revalidation failed or changed source data'; END IF;
 RAISE NOTICE 'PASS invalid row corrected and revalidated without changing incoming supplier data';
 PERFORM decide_import_rows(job,ARRAY[readiness_row],'approved','all');
 PERFORM commit_supplier_import(job);
 SELECT id INTO sp FROM supplier_products WHERE supplier_id=supplier AND match_key='qa|r9';
 UPDATE supplier_products SET stock='manual later edit' WHERE id=sp;
 result := rollback_supplier_import(job);
 IF (result->>'skipped')::int<>1 OR (SELECT stock FROM supplier_products WHERE id=sp)<>'manual later edit' THEN RAISE EXCEPTION 'Rollback overwrote a later edit: %',result; END IF;
 RAISE NOTICE 'PASS rollback preserves subsequent manual edits';
END $$;
ROLLBACK;
