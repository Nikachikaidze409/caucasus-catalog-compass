ALTER TABLE public.product_images ADD COLUMN active boolean NOT NULL DEFAULT true;
CREATE OR REPLACE FUNCTION public.sync_product_primary_image(_product uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE _primary uuid;
BEGIN
  UPDATE product_images SET is_primary=false WHERE product_id=_product AND NOT active AND is_primary;
  SELECT id INTO _primary FROM product_images WHERE product_id=_product AND active AND is_primary LIMIT 1;
  IF _primary IS NULL THEN
    SELECT id INTO _primary FROM product_images WHERE product_id=_product AND active ORDER BY position,created_at LIMIT 1;
    IF _primary IS NOT NULL THEN UPDATE product_images SET is_primary=true WHERE id=_primary; END IF;
  END IF;
  IF _primary IS NOT NULL THEN UPDATE products SET image_url=product_image_url(_primary),updated_at=now() WHERE id=_product AND image_url IS DISTINCT FROM product_image_url(_primary);
  ELSIF EXISTS(SELECT 1 FROM products WHERE id=_product AND image_url LIKE '/api/public/images/%') THEN UPDATE products SET image_url='',updated_at=now() WHERE id=_product;
  END IF;
END $$;
DO $$
DECLARE definition text;
BEGIN
  SELECT pg_get_functiondef('public.publish_master_product(uuid)'::regprocedure) INTO definition;
  definition:=replace(definition,'FROM product_images WHERE product_id = _product;','FROM product_images WHERE product_id = _product AND active;');
  EXECUTE definition;
END $$;
CREATE OR REPLACE FUNCTION public.validate_import_completeness() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
BEGIN
  IF NEW.status IN ('review','committed') AND NEW.status IS DISTINCT FROM OLD.status THEN
    IF NEW.total_rows <= 0 OR (SELECT count(*) FROM supplier_import_rows WHERE job_id=NEW.id AND classification<>'missing') <> NEW.total_rows THEN
      RAISE EXCEPTION 'Import is incomplete: not every row was received. Upload the same file again to resume.';
    END IF;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER import_completeness BEFORE UPDATE ON public.supplier_import_jobs FOR EACH ROW EXECUTE FUNCTION public.validate_import_completeness();
ALTER TABLE public.pricing_rules ADD CONSTRAINT pricing_rule_cost_range CHECK((min_cost IS NULL OR min_cost>=0) AND (max_cost IS NULL OR max_cost>=0) AND (min_cost IS NULL OR max_cost IS NULL OR max_cost>=min_cost)) NOT VALID;