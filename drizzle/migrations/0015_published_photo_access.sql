ALTER FUNCTION public.set_primary_product_image(uuid) SECURITY DEFINER;
CREATE OR REPLACE FUNCTION public.published_image_paths(_image uuid) RETURNS TABLE(storage_path text,thumb_path text) LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
  SELECT i.storage_path,i.thumb_path FROM product_images i WHERE i.id=_image AND EXISTS (SELECT 1 FROM store_products s WHERE s.status='published' AND s.gallery @> jsonb_build_array(jsonb_build_object('url',product_image_url(_image))))
$$;
REVOKE EXECUTE ON FUNCTION public.published_image_paths(uuid) FROM public;
GRANT EXECUTE ON FUNCTION public.published_image_paths(uuid) TO anon,authenticated,service_role;