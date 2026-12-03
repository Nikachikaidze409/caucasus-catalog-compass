CREATE OR REPLACE FUNCTION public.product_images_after_change() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF pg_trigger_depth() > 1 OR current_setting('cet.image_selection', true) = 'active' THEN RETURN NULL; END IF;
  PERFORM sync_product_primary_image(COALESCE(NEW.product_id, OLD.product_id));
  RETURN NULL;
END $$;
CREATE OR REPLACE FUNCTION public.set_primary_product_image(_image uuid) RETURNS void LANGUAGE plpgsql SET search_path = public AS $$
DECLARE _product uuid;
BEGIN
  PERFORM require_admin();
  SELECT product_id INTO _product FROM product_images WHERE id = _image;
  IF _product IS NULL THEN RAISE EXCEPTION 'Image not found'; END IF;
  PERFORM 1 FROM products WHERE id = _product FOR UPDATE;
  PERFORM set_config('cet.image_selection','active',true);
  UPDATE product_images SET is_primary = false WHERE product_id = _product AND is_primary AND id <> _image;
  UPDATE product_images SET is_primary = true WHERE id = _image;
  PERFORM set_config('cet.image_selection','',true);
  PERFORM sync_product_primary_image(_product);
  INSERT INTO field_ownership(product_id,field,owner,locked,source,updated_by) VALUES (_product,'image','manual',true,'administrator',auth.uid()) ON CONFLICT (product_id,field) DO UPDATE SET locked=true,owner='manual',updated_by=auth.uid(),updated_at=now();
END $$;
-- Internal helper is not directly callable by users; only the validated entry point invokes it.
REVOKE EXECUTE ON FUNCTION public.classify_import_job_base(uuid) FROM authenticated;
ALTER FUNCTION public.classify_import_job(uuid) SECURITY DEFINER;
CREATE OR REPLACE FUNCTION public.decide_pricing_proposals(_ids uuid[], _approve boolean) RETURNS jsonb LANGUAGE plpgsql SET search_path = public AS $$
DECLARE _count integer;
BEGIN
  PERFORM require_admin();
  PERFORM 1 FROM products p JOIN pricing_proposals pp ON pp.product_id=p.id WHERE pp.id=ANY(_ids) AND pp.status='pending' FOR UPDATE OF p,pp;
  IF _approve THEN
    IF EXISTS (SELECT 1 FROM products p JOIN pricing_proposals pp ON pp.product_id=p.id WHERE pp.id=ANY(_ids) AND pp.status='pending' AND p.retail_price IS DISTINCT FROM pp.current_price) THEN
      RAISE EXCEPTION 'Product prices changed after calculation. Calculate proposals again.';
    END IF;
    UPDATE products p SET retail_price=pp.proposed_price,promo_price=CASE WHEN p.promo_price >= pp.proposed_price THEN NULL ELSE p.promo_price END,updated_at=now()
    FROM pricing_proposals pp WHERE pp.id=ANY(_ids) AND pp.status='pending' AND pp.product_id=p.id;
  END IF;
  UPDATE pricing_proposals SET status=CASE WHEN _approve THEN 'approved' ELSE 'rejected' END,decided_by=auth.uid(),decided_at=now() WHERE id=ANY(_ids) AND status='pending';
  GET DIAGNOSTICS _count=ROW_COUNT;
  INSERT INTO activity_logs(actor,action,entity,details) VALUES (auth.uid(),CASE WHEN _approve THEN 'pricing_approved' ELSE 'pricing_rejected' END,'pricing',jsonb_build_object('total',_count));
  RETURN jsonb_build_object('total',_count);
END $$;