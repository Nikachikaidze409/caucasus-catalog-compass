CREATE TABLE public.product_images (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  storage_path text NOT NULL,
  thumb_path text NOT NULL,
  width integer,
  height integer,
  position integer NOT NULL DEFAULT 0,
  is_primary boolean NOT NULL DEFAULT false,
  source text NOT NULL DEFAULT 'upload' CHECK (source IN ('upload','supplier','enrichment')),
  source_url text NOT NULL DEFAULT '',
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX product_images_product_idx ON public.product_images(product_id, position);
CREATE UNIQUE INDEX product_images_one_primary ON public.product_images(product_id) WHERE is_primary;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.product_images TO authenticated;
GRANT ALL ON public.product_images TO service_role;
ALTER TABLE public.product_images ENABLE ROW LEVEL SECURITY;
CREATE POLICY admin_all ON public.product_images FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

ALTER TABLE public.store_products ADD COLUMN gallery jsonb NOT NULL DEFAULT '[]'::jsonb;

CREATE OR REPLACE FUNCTION public.product_image_url(_id uuid) RETURNS text LANGUAGE sql IMMUTABLE AS $$ SELECT '/api/public/images/' || _id::text $$;

-- Keeps exactly one primary image (first by position when none chosen) and mirrors it to products.image_url.
CREATE OR REPLACE FUNCTION public.sync_product_primary_image(_product uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _primary uuid;
BEGIN
  SELECT id INTO _primary FROM product_images WHERE product_id = _product AND is_primary LIMIT 1;
  IF _primary IS NULL THEN
    SELECT id INTO _primary FROM product_images WHERE product_id = _product ORDER BY position, created_at LIMIT 1;
    IF _primary IS NOT NULL THEN UPDATE product_images SET is_primary = true WHERE id = _primary; END IF;
  END IF;
  IF _primary IS NOT NULL THEN
    UPDATE products SET image_url = product_image_url(_primary), updated_at = now() WHERE id = _product AND image_url IS DISTINCT FROM product_image_url(_primary);
  ELSIF EXISTS (SELECT 1 FROM products WHERE id = _product AND image_url LIKE '/api/public/images/%') THEN
    UPDATE products SET image_url = '', updated_at = now() WHERE id = _product;
  END IF;
END $$;
REVOKE EXECUTE ON FUNCTION public.sync_product_primary_image(uuid) FROM public, anon, authenticated;

CREATE OR REPLACE FUNCTION public.product_images_after_change() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF pg_trigger_depth() > 1 THEN RETURN NULL; END IF;
  PERFORM sync_product_primary_image(COALESCE(NEW.product_id, OLD.product_id));
  RETURN NULL;
END $$;
CREATE TRIGGER product_images_sync AFTER INSERT OR UPDATE OR DELETE ON public.product_images FOR EACH ROW EXECUTE FUNCTION public.product_images_after_change();

CREATE OR REPLACE FUNCTION public.set_primary_product_image(_image uuid) RETURNS void LANGUAGE plpgsql SET search_path = public AS $$
DECLARE _product uuid;
BEGIN
  PERFORM require_admin();
  SELECT product_id INTO _product FROM product_images WHERE id = _image;
  IF _product IS NULL THEN RAISE EXCEPTION 'Image not found'; END IF;
  UPDATE product_images SET is_primary = false WHERE product_id = _product AND is_primary AND id <> _image;
  UPDATE product_images SET is_primary = true WHERE id = _image;
  INSERT INTO field_ownership(product_id, field, owner, locked, source, updated_by) VALUES (_product, 'image', 'manual', true, 'administrator', auth.uid())
  ON CONFLICT DO NOTHING;
END $$;

CREATE OR REPLACE FUNCTION public.reorder_product_images(_product uuid, _ids uuid[]) RETURNS void LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  PERFORM require_admin();
  UPDATE product_images i SET position = o.ord FROM unnest(_ids) WITH ORDINALITY AS o(id, ord) WHERE i.id = o.id AND i.product_id = _product;
END $$;

CREATE OR REPLACE FUNCTION public.publish_master_product(_product uuid)
 RETURNS uuid LANGUAGE plpgsql SET search_path TO 'public'
AS $function$
DECLARE p products; _brand uuid; _sp uuid; loc text; tr jsonb; _gallery jsonb;
BEGIN
  PERFORM public.require_admin();
  SELECT * INTO p FROM products WHERE id = _product FOR UPDATE;
  IF p.id IS NULL THEN RAISE EXCEPTION 'Product not found'; END IF;
  IF p.retail_price IS NULL OR p.retail_price <= 0 THEN RAISE EXCEPTION 'Set an approved retail selling price before publishing'; END IF;
  IF p.category_id IS NULL THEN RAISE EXCEPTION 'Choose a category before publishing'; END IF;
  IF p.image_url = '' THEN RAISE EXCEPTION 'Add a product image before publishing'; END IF;
  IF COALESCE((p.translations->'ka'->>'approved')::boolean, false) IS NOT TRUE THEN RAISE EXCEPTION 'Approve the Georgian title and description before publishing'; END IF;
  IF p.promo_price IS NOT NULL AND p.promo_price >= p.retail_price THEN RAISE EXCEPTION 'Promotional price must be lower than the retail price'; END IF;
  SELECT COALESCE(jsonb_agg(jsonb_build_object('url', product_image_url(id), 'thumb', product_image_url(id) || '?size=thumb', 'width', width, 'height', height) ORDER BY is_primary DESC, position, created_at), '[]'::jsonb)
    INTO _gallery FROM product_images WHERE product_id = _product;
  INSERT INTO brands(name) VALUES (p.brand) ON CONFLICT (name) DO NOTHING;
  SELECT id INTO _brand FROM brands WHERE name = p.brand;
  IF p.store_product_id IS NULL THEN
    INSERT INTO store_products(brand_id, category_id, slug, sku, model, price, previous_price, image_url, is_preview, status, specs, gallery)
    VALUES (_brand, p.category_id, regexp_replace(lower(p.brand || '-' || p.model), '[^a-z0-9]+', '-', 'g') || '-' || substr(p.id::text, 1, 6), 'CET-' || upper(substr(replace(p.id::text,'-',''), 1, 10)), p.model, COALESCE(p.promo_price, p.retail_price), CASE WHEN p.promo_price IS NULL THEN NULL ELSE p.retail_price END, p.image_url, false, 'published', p.specs, _gallery)
    RETURNING id INTO _sp;
  ELSE
    _sp := p.store_product_id;
    UPDATE store_products SET brand_id = _brand, category_id = p.category_id, model = p.model, price = COALESCE(p.promo_price, p.retail_price), previous_price = CASE WHEN p.promo_price IS NULL THEN NULL ELSE p.retail_price END, image_url = p.image_url, is_preview = false, status = 'published', specs = p.specs, gallery = _gallery WHERE id = _sp;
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