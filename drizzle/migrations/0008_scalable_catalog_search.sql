CREATE EXTENSION IF NOT EXISTS pg_trgm WITH SCHEMA extensions;
ALTER TABLE public.store_products ADD COLUMN IF NOT EXISTS specs text NOT NULL DEFAULT '';
CREATE INDEX IF NOT EXISTS store_products_status_created_idx ON public.store_products (status, created_at);
CREATE INDEX IF NOT EXISTS store_products_status_price_idx ON public.store_products (status, price);
CREATE INDEX IF NOT EXISTS store_products_category_idx ON public.store_products (category_id);
CREATE INDEX IF NOT EXISTS store_products_brand_idx ON public.store_products (brand_id);
CREATE INDEX IF NOT EXISTS store_products_featured_idx ON public.store_products (featured) WHERE status = 'published';
CREATE INDEX IF NOT EXISTS store_products_model_trgm ON public.store_products USING gin (model extensions.gin_trgm_ops);
CREATE INDEX IF NOT EXISTS store_products_sku_trgm ON public.store_products USING gin (sku extensions.gin_trgm_ops);
CREATE INDEX IF NOT EXISTS store_products_specs_trgm ON public.store_products USING gin (specs extensions.gin_trgm_ops);
CREATE INDEX IF NOT EXISTS product_translations_title_trgm ON public.product_translations USING gin (title extensions.gin_trgm_ops);
CREATE INDEX IF NOT EXISTS product_translations_product_locale_idx ON public.product_translations (product_id, locale);
CREATE INDEX IF NOT EXISTS categories_parent_idx ON public.categories (parent_id);

CREATE OR REPLACE FUNCTION public.search_catalog(_locale text, _q text, _category text, _brands text[], _min numeric, _max numeric, _offers boolean, _available boolean, _spec text, _sort text, _page integer, _page_size integer)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY INVOKER SET search_path = public, extensions AS $$
DECLARE _cats uuid[]; _size int := LEAST(GREATEST(COALESCE(_page_size, 24), 1), 96); _off int := (GREATEST(COALESCE(_page, 1), 1) - 1) * LEAST(GREATEST(COALESCE(_page_size, 24), 1), 96); _like text := '%' || replace(replace(replace(trim(COALESCE(_q,'')), '\', '\\'), '%', '\%'), '_', '\_') || '%'; _spec_like text := '%' || replace(replace(replace(trim(COALESCE(_spec,'')), '\', '\\'), '%', '\%'), '_', '\_') || '%'; result jsonb;
BEGIN
  IF COALESCE(_category, '') <> '' THEN
    WITH RECURSIVE tree AS (SELECT id FROM categories WHERE slug = _category AND active UNION SELECT c.id FROM categories c JOIN tree t ON c.parent_id = t.id WHERE c.active) SELECT array_agg(id) INTO _cats FROM tree;
    IF _cats IS NULL THEN _cats := ARRAY[]::uuid[]; END IF;
  END IF;
  WITH base AS (
    SELECT sp.*, b.name AS brand_name, c.slug AS category_slug,
      COALESCE((SELECT t.title FROM product_translations t WHERE t.product_id = sp.id AND t.locale = _locale), sp.model) AS sort_title
    FROM store_products sp JOIN brands b ON b.id = sp.brand_id JOIN categories c ON c.id = sp.category_id
    WHERE sp.status = 'published'
      AND (_cats IS NULL OR sp.category_id = ANY(_cats))
      AND (COALESCE(_min, 0) <= 0 OR sp.price >= _min)
      AND (_max IS NULL OR _max <= 0 OR sp.price <= _max)
      AND (NOT COALESCE(_offers, false) OR (sp.previous_price IS NOT NULL AND sp.previous_price > sp.price))
      AND (NOT COALESCE(_available, false) OR sp.available)
      AND (trim(COALESCE(_spec,'')) = '' OR sp.specs ILIKE _spec_like)
      AND (trim(COALESCE(_q,'')) = '' OR sp.model ILIKE _like OR sp.sku ILIKE _like OR b.name ILIKE _like OR sp.specs ILIKE _like OR EXISTS (SELECT 1 FROM product_translations t WHERE t.product_id = sp.id AND (t.title ILIKE _like OR t.description ILIKE _like)))
  ), filtered AS (SELECT * FROM base WHERE _brands IS NULL OR cardinality(_brands) = 0 OR brand_name = ANY(_brands)),
  page AS (
    SELECT * FROM filtered ORDER BY
      CASE WHEN _sort = 'price-low' THEN price END ASC NULLS LAST,
      CASE WHEN _sort = 'price-high' THEN price END DESC NULLS LAST,
      CASE WHEN _sort = 'name' THEN sort_title END ASC,
      CASE WHEN _sort NOT IN ('price-low','price-high','name') THEN featured END DESC,
      created_at, id
    LIMIT _size OFFSET _off)
  SELECT jsonb_build_object(
    'total', (SELECT count(*) FROM filtered),
    'brands', COALESCE((SELECT jsonb_agg(jsonb_build_object('name', brand_name, 'count', n) ORDER BY brand_name) FROM (SELECT brand_name, count(*) n FROM base GROUP BY brand_name) x), '[]'::jsonb),
    'items', COALESCE((SELECT jsonb_agg(jsonb_build_object('id', p.id, 'slug', p.slug, 'sku', p.sku, 'model', p.model, 'price', p.price, 'previousPrice', p.previous_price, 'image', p.image_url, 'available', p.available, 'featured', p.featured, 'preview', p.is_preview, 'brand', p.brand_name, 'category', p.category_slug, 'specs', p.specs,
      'translations', COALESCE((SELECT jsonb_agg(jsonb_build_object('locale', t.locale, 'title', t.title, 'description', t.description)) FROM product_translations t WHERE t.product_id = p.id), '[]'::jsonb)) ORDER BY rn) FROM (SELECT page.*, row_number() OVER () rn FROM page) p), '[]'::jsonb)
  ) INTO result;
  RETURN result;
END $$;
GRANT EXECUTE ON FUNCTION public.search_catalog(text, text, text, text[], numeric, numeric, boolean, boolean, text, text, integer, integer) TO anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.publish_master_product(_product uuid)
 RETURNS uuid LANGUAGE plpgsql SET search_path TO 'public'
AS $function$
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
    INSERT INTO store_products(brand_id, category_id, slug, sku, model, price, previous_price, image_url, is_preview, status, specs)
    VALUES (_brand, p.category_id, regexp_replace(lower(p.brand || '-' || p.model), '[^a-z0-9]+', '-', 'g') || '-' || substr(p.id::text, 1, 6), 'CET-' || upper(substr(replace(p.id::text,'-',''), 1, 10)), p.model, COALESCE(p.promo_price, p.retail_price), CASE WHEN p.promo_price IS NULL THEN NULL ELSE p.retail_price END, p.image_url, false, 'published', p.specs)
    RETURNING id INTO _sp;
  ELSE
    _sp := p.store_product_id;
    UPDATE store_products SET brand_id = _brand, category_id = p.category_id, model = p.model, price = COALESCE(p.promo_price, p.retail_price), previous_price = CASE WHEN p.promo_price IS NULL THEN NULL ELSE p.retail_price END, image_url = p.image_url, is_preview = false, status = 'published', specs = p.specs WHERE id = _sp;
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
END $function$;