-- Run only against an isolated local database with the catalog schema and search_catalog loaded.
-- Never load these synthetic rows into the project database.
INSERT INTO public.brands(name) SELECT 'PerfBrand' || g FROM generate_series(1,40) g;
INSERT INTO public.store_products(brand_id,category_id,slug,sku,model,price,previous_price,image_url,available,featured,is_preview,status,specs)
SELECT (SELECT id FROM public.brands WHERE name='PerfBrand' || (1+g%40)),
 (SELECT id FROM public.categories ORDER BY id OFFSET (g%7) LIMIT 1),
 'isolated-perf-' || g,'PERF-' || g,'Model X' || g,50+g%3000,
 CASE WHEN g%5=0 THEN 80+g%3000 END,'',g%3<>0,g%50=0,true,'published',
 'RAM: ' || (4*(1+g%8)) || 'GB; Screen: ' || (13+g%4) || ' inch'
FROM generate_series(1,10000) g;
INSERT INTO public.product_translations(product_id,locale,title,description,approved)
SELECT id,l,'სატესტო პროდუქტი ' || model || ' ' || l,'Test',true
FROM public.store_products CROSS JOIN unnest(ARRAY['ka','en','ru']) l WHERE slug LIKE 'isolated-perf-%';
ANALYZE public.store_products;
ANALYZE public.product_translations;
CREATE TEMP TABLE perf_results(label text,ms numeric,total integer,returned integer);
-- Exercise the same anonymous policies used by the storefront.
GRANT INSERT ON perf_results TO anon;
SET ROLE anon;
DO $$
DECLARE t0 timestamptz; r jsonb;
BEGIN
 t0:=clock_timestamp();r:=public.search_catalog('ka','',NULL,NULL,NULL,NULL,false,false,'','featured',1,24);
 INSERT INTO perf_results VALUES ('featured page 1',extract(epoch FROM clock_timestamp()-t0)*1000,(r->>'total')::integer,jsonb_array_length(r->'items'));
 IF (r->>'total')::integer<>10004 OR jsonb_array_length(r->'items')<>24 THEN RAISE EXCEPTION 'Catalog count/pagination failed'; END IF;
 t0:=clock_timestamp();r:=public.search_catalog('ka','სატესტო პროდუქტი',NULL,NULL,NULL,NULL,false,false,'','featured',1,24);
 INSERT INTO perf_results VALUES ('Georgian title search',extract(epoch FROM clock_timestamp()-t0)*1000,(r->>'total')::integer,jsonb_array_length(r->'items'));
 IF (r->>'total')::integer<>10000 THEN RAISE EXCEPTION 'Georgian search failed'; END IF;
 t0:=clock_timestamp();r:=public.search_catalog('en','X123',NULL,NULL,NULL,NULL,false,false,'','featured',1,24);
 INSERT INTO perf_results VALUES ('model search',extract(epoch FROM clock_timestamp()-t0)*1000,(r->>'total')::integer,jsonb_array_length(r->'items'));
 IF (r->>'total')::integer<>11 THEN RAISE EXCEPTION 'Model search failed'; END IF;
 t0:=clock_timestamp();r:=public.search_catalog('en','',NULL,ARRAY['PerfBrand4'],100,2900,false,true,'16GB','price-low',2,24);
 INSERT INTO perf_results VALUES ('brand price stock spec filters',extract(epoch FROM clock_timestamp()-t0)*1000,(r->>'total')::integer,jsonb_array_length(r->'items'));
 IF (r->>'total')::integer<>156 THEN RAISE EXCEPTION 'Combined filters failed'; END IF;
 t0:=clock_timestamp();r:=public.search_catalog('ru','',NULL,NULL,NULL,NULL,true,false,'','name',80,24);
 INSERT INTO perf_results VALUES ('offers name sort page 80',extract(epoch FROM clock_timestamp()-t0)*1000,(r->>'total')::integer,jsonb_array_length(r->'items'));
 t0:=clock_timestamp();r:=public.search_catalog('ka','',NULL,NULL,NULL,NULL,false,false,'','price-high',400,24);
 INSERT INTO perf_results VALUES ('price sort page 400',extract(epoch FROM clock_timestamp()-t0)*1000,(r->>'total')::integer,jsonb_array_length(r->'items'));
END $$;
RESET ROLE;
SELECT * FROM perf_results;
