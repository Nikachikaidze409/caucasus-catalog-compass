CREATE OR REPLACE FUNCTION public.complete_ai_enrichment_item(_item uuid,_worker uuid,_result jsonb,_input_tokens integer,_output_tokens integer) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE i ai_job_items; j ai_jobs; _inserted boolean; _completed jsonb;
BEGIN
  SELECT * INTO i FROM ai_job_items WHERE id=_item FOR UPDATE; SELECT * INTO j FROM ai_jobs WHERE id=i.job_id FOR UPDATE;
  IF i.id IS NULL OR i.status<>'processing' OR j.lease_token IS DISTINCT FROM _worker THEN RAISE EXCEPTION 'AI job lease is no longer valid' USING ERRCODE='40001'; END IF;
  INSERT INTO ai_job_item_results(item_id,locale,value,input_tokens,output_tokens) VALUES(_item,'',_result,GREATEST(_input_tokens,0),GREATEST(_output_tokens,0)) ON CONFLICT DO NOTHING;
  _inserted:=FOUND;
  IF _inserted THEN UPDATE ai_job_items SET input_tokens=input_tokens+GREATEST(_input_tokens,0),output_tokens=output_tokens+GREATEST(_output_tokens,0),updated_at=now() WHERE id=_item; END IF;
  SELECT complete_ai_job_item(_item,_worker,_result) INTO _completed;
  RETURN _completed;
END $$;
REVOKE ALL ON FUNCTION public.complete_ai_enrichment_item(uuid,uuid,jsonb,integer,integer) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.complete_ai_enrichment_item(uuid,uuid,jsonb,integer,integer) TO service_role;

CREATE OR REPLACE FUNCTION public.approve_enrichment_image(_suggestion uuid,_storage_path text,_thumb_path text,_width integer,_height integer,_source_url text) RETURNS jsonb LANGUAGE plpgsql SET search_path=public AS $$
DECLARE s enrichment_suggestions; _id uuid; _position integer;
BEGIN
  PERFORM require_admin(); SELECT * INTO s FROM enrichment_suggestions WHERE id=_suggestion AND kind='image' FOR UPDATE;
  IF s.id IS NULL OR s.status<>'pending' THEN RAISE EXCEPTION 'Suggestion not found'; END IF;
  PERFORM 1 FROM products WHERE id=s.product_id FOR UPDATE; IF NOT FOUND THEN RAISE EXCEPTION 'Product not found'; END IF;
  IF _storage_path='' OR _thumb_path='' OR _width<=0 OR _height<=0 THEN RAISE EXCEPTION 'Validated image data is required'; END IF;
  IF _storage_path NOT LIKE 'products/'||s.product_id::text||'/%' OR _thumb_path NOT LIKE 'products/'||s.product_id::text||'/%' OR _source_url IS DISTINCT FROM (s.value->>0) THEN RAISE EXCEPTION 'Validated image data is required'; END IF;
  SELECT count(*) INTO _position FROM product_images WHERE product_id=s.product_id AND active;
  IF _position>=20 THEN RAISE EXCEPTION 'A product can have at most 20 images'; END IF;
  INSERT INTO product_images(product_id,storage_path,thumb_path,width,height,position,source,source_url,created_by) VALUES(s.product_id,_storage_path,_thumb_path,_width,_height,_position,'enrichment',_source_url,auth.uid()) RETURNING id INTO _id;
  UPDATE enrichment_suggestions SET status='approved',decided_by=auth.uid(),decided_at=now() WHERE id=s.id;
  INSERT INTO activity_logs(actor,action,entity,entity_id,details) VALUES(auth.uid(),'enrichment_image_approved','product_image',_id,jsonb_build_object('product_id',s.product_id));
  RETURN jsonb_build_object('status','approved','image_id',_id);
END $$;