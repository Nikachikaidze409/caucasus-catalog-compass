\set ON_ERROR_STOP on
SET client_min_messages=warning;
INSERT INTO auth.users(id,email) VALUES
('00000000-0000-0000-0000-0000000000a1','admin@example.test'),
('00000000-0000-0000-0000-0000000000c1','retail@example.test'),
('00000000-0000-0000-0000-0000000000c2','other@example.test'),
('00000000-0000-0000-0000-0000000000c3','company@example.test');
INSERT INTO public.profiles(id,first_name,last_name,phone,account_type,company_name,company_id,address,corporate_approved) VALUES
('00000000-0000-0000-0000-0000000000a1','Admin','User','+995500000001','individual','','','',false),
('00000000-0000-0000-0000-0000000000c1','Retail','Customer','+995500000002','individual','','','Tbilisi',false),
('00000000-0000-0000-0000-0000000000c2','Other','Customer','+995500000003','individual','','','',false),
('00000000-0000-0000-0000-0000000000c3','Company','Contact','+995500000004','company','Test Company','123456789','Batumi',true);
INSERT INTO public.user_roles(user_id,role) VALUES('00000000-0000-0000-0000-0000000000a1','admin'),('00000000-0000-0000-0000-0000000000c1','user'),('00000000-0000-0000-0000-0000000000c2','user'),('00000000-0000-0000-0000-0000000000c3','user');
INSERT INTO public.brands(id,name) VALUES('10000000-0000-0000-0000-000000000001','Test Brand');
INSERT INTO public.categories(id,slug,names) VALUES('20000000-0000-0000-0000-000000000001','test','{"ka":"ტესტი","en":"Test","ru":"Тест"}');
INSERT INTO public.suppliers(id,legal_name) VALUES('50000000-0000-0000-0000-000000000001','Private Supplier');
INSERT INTO public.products(id,brand,model,match_key,title,category_id,retail_price,corporate_price,preferred_supplier_id,status,weight_kg,length_cm,width_cm,height_cm) VALUES('40000000-0000-0000-0000-000000000001','Test Brand','Model 1','test|model1','Test Product','20000000-0000-0000-0000-000000000001',118,106.20,'50000000-0000-0000-0000-000000000001','published',2,30,20,10);
INSERT INTO public.store_products(id,brand_id,category_id,slug,sku,model,price,previous_price,image_url,available,is_preview,status) VALUES('30000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-000000000001','test-product','TEST-1','Model 1',118,128,'https://example.test/image.webp',true,false,'published');
UPDATE public.products SET store_product_id='30000000-0000-0000-0000-000000000001' WHERE id='40000000-0000-0000-0000-000000000001';
INSERT INTO public.product_translations(product_id,locale,title,description,approved) VALUES('30000000-0000-0000-0000-000000000001','en','Test Product','',true),('30000000-0000-0000-0000-000000000001','ka','ტესტ პროდუქტი','',true);
INSERT INTO public.supplier_products(supplier_id,master_product_id,match_key,purchase_price,currency) VALUES('50000000-0000-0000-0000-000000000001','40000000-0000-0000-0000-000000000001','test|model1',50,'GEL');
INSERT INTO public.delivery_rules(name,customer_type,fee,free_above,priority) VALUES('Georgia test rule','all',10,200,1);
INSERT INTO public.website_settings(key,value,public) VALUES('commerce_settings','{"vat_rate":18,"prices_include_vat":true,"delivery_prices_include_vat":true,"admin_notification_email":"mariam@caucasustrading.com"}',false),('exchange_rates','{"GEL":1}',false);

-- Guest merge is capped and only the authenticated owner receives the rows.
SET request.jwt.claim.sub='00000000-0000-0000-0000-0000000000c1';
SELECT public.merge_guest_cart('[{"product_id":"30000000-0000-0000-0000-000000000001","quantity":2}]');
SELECT public.merge_guest_cart('[{"product_id":"30000000-0000-0000-0000-000000000001","quantity":3}]');
DO $$ BEGIN IF (SELECT quantity FROM public.cart_items WHERE user_id='00000000-0000-0000-0000-0000000000c1')<>5 THEN RAISE EXCEPTION 'guest merge failed'; END IF; END $$;
DO $$ DECLARE q jsonb; BEGIN q:=public.quote_cart('[{"product_id":"30000000-0000-0000-0000-000000000001","quantity":1}]','en','pickup','',''); IF (q->>'unit_price') IS NOT NULL THEN RAISE EXCEPTION 'unexpected shape'; END IF; IF q->>'grand_total'<>'118.00' OR q->>'net_total'<>'100.00' OR q->>'vat_total'<>'18.00' THEN RAISE EXCEPTION 'VAT quote mismatch: %',q; END IF; IF q->>'corporate_pricing'<>'false' THEN RAISE EXCEPTION 'corporate price leaked'; END IF; END $$;
DO $$ DECLARE q jsonb; BEGIN q:=public.quote_cart('[{"product_id":"30000000-0000-0000-0000-000000000001","quantity":1}]','en','delivery','Tbilisi','Tbilisi'); IF q->>'delivery_fee'<>'10.00' OR q->>'grand_total'<>'128.00' THEN RAISE EXCEPTION 'delivery quote mismatch: %',q; END IF; END $$;

-- Retail order: server-computed VAT/cost snapshot and idempotent retry.
DO $$ DECLARE created jsonb; again jsonb; o public.orders; BEGIN
 created:=public.create_order(jsonb_build_object('idempotency_key','aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1','locale','en','items',jsonb_build_array(jsonb_build_object('product_id','30000000-0000-0000-0000-000000000001','quantity',1,'unit_price',118)),'delivery_method','pickup','delivery_fee',0,'contact_person','Retail Customer','phone','+995500000002','email','retail@example.test','company_name','','company_id','','address','','comment','','terms_accepted',true));
 again:=public.create_order(jsonb_build_object('idempotency_key','aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1','locale','en','items',jsonb_build_array(jsonb_build_object('product_id','30000000-0000-0000-0000-000000000001','quantity',1,'unit_price',118)),'delivery_method','pickup','delivery_fee',0,'contact_person','Retail Customer','phone','+995500000002','email','retail@example.test','terms_accepted',true));
 IF created->>'id'<>again->>'id' OR again->>'duplicate'<>'true' THEN RAISE EXCEPTION 'idempotency failed'; END IF;
 SELECT * INTO o FROM public.orders WHERE id=(created->>'id')::uuid;
 IF o.grand_total<>118 OR o.net_total<>100 OR o.vat_total<>18 OR o.internal_purchase_cost<>50 OR o.expected_gross_profit<>50 THEN RAISE EXCEPTION 'retail order snapshot mismatch: %',o; END IF;
 IF (SELECT count(*) FROM public.orders WHERE user_id=auth.uid())<>1 THEN RAISE EXCEPTION 'duplicate order inserted'; END IF;
END $$;

-- Price and availability changes are rejected instead of silently accepted.
UPDATE public.store_products SET price=120 WHERE id='30000000-0000-0000-0000-000000000001';
DO $$ BEGIN BEGIN PERFORM public.create_order(jsonb_build_object('idempotency_key','aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa2','locale','en','items',jsonb_build_array(jsonb_build_object('product_id','30000000-0000-0000-0000-000000000001','quantity',1,'unit_price',118)),'delivery_method','pickup','delivery_fee',0,'contact_person','Retail Customer','phone','+995500000002','email','retail@example.test','terms_accepted',true)); RAISE EXCEPTION 'stale price accepted'; EXCEPTION WHEN OTHERS THEN IF SQLERRM NOT LIKE '%PRICE_CHANGED%' THEN RAISE; END IF; END; END $$;
UPDATE public.store_products SET available=false WHERE id='30000000-0000-0000-0000-000000000001';
DO $$ BEGIN BEGIN PERFORM public.create_order(jsonb_build_object('idempotency_key','aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa3','locale','en','items',jsonb_build_array(jsonb_build_object('product_id','30000000-0000-0000-0000-000000000001','quantity',1,'unit_price',120)),'delivery_method','pickup','delivery_fee',0,'contact_person','Retail Customer','phone','+995500000002','email','retail@example.test','terms_accepted',true)); RAISE EXCEPTION 'unavailable product accepted'; EXCEPTION WHEN OTHERS THEN IF SQLERRM NOT LIKE '%PRODUCT_UNAVAILABLE%' THEN RAISE; END IF; END; END $$;
DO $$ BEGIN IF (SELECT selling_price FROM public.order_items LIMIT 1)<>118 THEN RAISE EXCEPTION 'historical order price changed'; END IF; END $$;

-- Corporate price applies only to an approved company and remains net-of-VAT profitable.
UPDATE public.store_products SET available=true,price=118 WHERE id='30000000-0000-0000-0000-000000000001';
SET request.jwt.claim.sub='00000000-0000-0000-0000-0000000000c3';
DO $$ DECLARE created jsonb; o public.orders; BEGIN
 created:=public.create_order(jsonb_build_object('idempotency_key','aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa4','locale','en','items',jsonb_build_array(jsonb_build_object('product_id','30000000-0000-0000-0000-000000000001','quantity',1,'unit_price',106.20)),'delivery_method','pickup','delivery_fee',0,'contact_person','Company Contact','phone','+995500000004','email','company@example.test','company_name','Test Company','company_id','123456789','address','Batumi','terms_accepted',true));
 SELECT * INTO o FROM public.orders WHERE id=(created->>'id')::uuid;
 IF o.grand_total<>106.20 OR o.net_total<>90 OR o.vat_total<>16.20 OR o.expected_gross_profit<>40 THEN RAISE EXCEPTION 'corporate snapshot mismatch: %',o; END IF;
END $$;

-- Admin adjustment, stale-edit rejection, payment and dashboard.
SET request.jwt.claim.sub='00000000-0000-0000-0000-0000000000a1';
DO $$ DECLARE o public.orders; BEGIN SELECT * INTO o FROM public.orders WHERE customer_type='individual' LIMIT 1; PERFORM public.admin_update_order(o.id,o.updated_at,'under_review',7,false,'Checked'); BEGIN PERFORM public.admin_update_order(o.id,o.updated_at,'confirmed',7,false,'Stale'); RAISE EXCEPTION 'stale order edit accepted'; EXCEPTION WHEN OTHERS THEN IF SQLERRM NOT LIKE '%another administrator%' THEN RAISE; END IF; END; END $$;
DO $$ DECLARE o public.orders; BEGIN SELECT * INTO o FROM public.orders WHERE customer_type='individual' LIMIT 1; PERFORM public.admin_record_payment(o.id,o.updated_at,o.grand_total,'bank_transfer','TEST-LOCAL',''); END $$;
DO $$ DECLARE d jsonb; BEGIN d:=public.sales_dashboard('2000-01-01','2100-01-01'); IF d->>'total_orders'<>'2' OR d->>'received_payments'<>'125.00' THEN RAISE EXCEPTION 'dashboard mismatch: %',d; END IF; END $$;

-- Customer-safe detail excludes costs and RLS hides other customers' orders.
SET ROLE authenticated; SET request.jwt.claim.sub='00000000-0000-0000-0000-0000000000c2';
DO $$ DECLARE detail jsonb; BEGIN IF (SELECT count(*) FROM public.orders)<>0 THEN RAISE EXCEPTION 'RLS exposed another customer order'; END IF; BEGIN detail:=public.my_order((SELECT id FROM public.orders LIMIT 1)); RAISE EXCEPTION 'cross-customer detail exposed'; EXCEPTION WHEN OTHERS THEN IF SQLERRM NOT LIKE '%Order not found%' THEN RAISE; END IF; END; END $$;
RESET ROLE;
SET request.jwt.claim.sub='00000000-0000-0000-0000-0000000000c1';
DO $$ DECLARE detail jsonb; BEGIN detail:=public.my_order((SELECT id FROM public.orders WHERE user_id=auth.uid() LIMIT 1)); IF detail->'order' ? 'internal_purchase_cost' OR detail->'items'->0 ? 'purchase_cost' THEN RAISE EXCEPTION 'private cost exposed'; END IF; END $$;
RESET ROLE;
SELECT 'ALL ISOLATED COMMERCE ASSERTIONS PASSED' AS result;
