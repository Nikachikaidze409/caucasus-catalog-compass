CREATE TABLE public.ai_jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), kind text NOT NULL CHECK(kind IN ('translation','enrichment')),
  status text NOT NULL DEFAULT 'queued' CHECK(status IN ('queued','running','paused','completed','completed_with_errors','failed','cancelled')),
  target_locales jsonb NOT NULL DEFAULT '[]'::jsonb, selected_count integer NOT NULL,
  estimated_input_tokens integer NOT NULL DEFAULT 0, estimated_output_tokens integer NOT NULL DEFAULT 0, estimated_credits numeric(14,6) NOT NULL DEFAULT 0,
  actual_input_tokens integer NOT NULL DEFAULT 0, actual_output_tokens integer NOT NULL DEFAULT 0, actual_credits numeric(14,6) NOT NULL DEFAULT 0,
  pause_reason text, resume_at timestamptz, cancel_requested boolean NOT NULL DEFAULT false, lease_token uuid, lease_expires_at timestamptz,
  created_by uuid NOT NULL DEFAULT auth.uid(), approved_by uuid NOT NULL DEFAULT auth.uid(), created_at timestamptz NOT NULL DEFAULT now(), approved_at timestamptz NOT NULL DEFAULT now(),
  started_at timestamptz, finished_at timestamptz, updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ai_jobs_queue_idx ON public.ai_jobs(status,created_at);
CREATE TABLE public.ai_job_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), job_id uuid NOT NULL REFERENCES public.ai_jobs(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','processing','completed','failed','skipped','cancelled')),
  attempts integer NOT NULL DEFAULT 0, error text, result jsonb NOT NULL DEFAULT '{}'::jsonb,
  input_tokens integer NOT NULL DEFAULT 0, output_tokens integer NOT NULL DEFAULT 0,
  started_at timestamptz, completed_at timestamptz, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(), UNIQUE(job_id,product_id)
);
CREATE INDEX ai_job_items_queue_idx ON public.ai_job_items(job_id,status,created_at);
CREATE TABLE public.ai_job_item_results (
  item_id uuid NOT NULL REFERENCES public.ai_job_items(id) ON DELETE CASCADE, locale text NOT NULL DEFAULT '', value jsonb NOT NULL DEFAULT '{}'::jsonb,
  input_tokens integer NOT NULL DEFAULT 0, output_tokens integer NOT NULL DEFAULT 0, created_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(item_id,locale)
);
ALTER TABLE public.enrichment_suggestions ADD COLUMN job_id uuid REFERENCES public.ai_jobs(id) ON DELETE SET NULL;
GRANT SELECT ON public.ai_jobs,public.ai_job_items,public.ai_job_item_results TO authenticated;
GRANT ALL ON public.ai_jobs,public.ai_job_items,public.ai_job_item_results TO service_role;
ALTER TABLE public.ai_jobs ENABLE ROW LEVEL SECURITY; ALTER TABLE public.ai_job_items ENABLE ROW LEVEL SECURITY; ALTER TABLE public.ai_job_item_results ENABLE ROW LEVEL SECURITY;
CREATE POLICY admin_select ON public.ai_jobs FOR SELECT TO authenticated USING(public.has_role(auth.uid(),'admin'));
CREATE POLICY admin_select ON public.ai_job_items FOR SELECT TO authenticated USING(public.has_role(auth.uid(),'admin'));
CREATE POLICY admin_select ON public.ai_job_item_results FOR SELECT TO authenticated USING(public.has_role(auth.uid(),'admin'));

CREATE OR REPLACE FUNCTION public.ai_job_totals(_job uuid) RETURNS void LANGUAGE plpgsql SET search_path=public AS $$
DECLARE _counts record; _tokens record;
BEGIN
  SELECT count(*) FILTER(WHERE status IN('pending','processing')) AS open,count(*) FILTER(WHERE status='failed') AS failed,count(*) FILTER(WHERE status='completed') AS completed INTO _counts FROM ai_job_items WHERE job_id=_job;
  SELECT COALESCE(sum(input_tokens),0) AS input,COALESCE(sum(output_tokens),0) AS output INTO _tokens FROM ai_job_items WHERE job_id=_job;
  UPDATE ai_jobs SET actual_input_tokens=_tokens.input,actual_output_tokens=_tokens.output,actual_credits=round((_tokens.input*0.00004+_tokens.output*0.0002)::numeric,6),updated_at=now(),
    status=CASE WHEN cancel_requested THEN 'cancelled' WHEN _counts.open=0 AND _counts.failed>0 THEN 'completed_with_errors' WHEN _counts.open=0 THEN 'completed' ELSE status END,
    finished_at=CASE WHEN cancel_requested OR _counts.open=0 THEN now() ELSE finished_at END WHERE id=_job;
END $$;
REVOKE ALL ON FUNCTION public.ai_job_totals(uuid) FROM PUBLIC,anon,authenticated; GRANT EXECUTE ON FUNCTION public.ai_job_totals(uuid) TO service_role;

CREATE OR REPLACE FUNCTION public.create_ai_job(_kind text,_product_ids uuid[],_target_locales jsonb,_estimated_input integer,_estimated_output integer,_estimated_credits numeric) RETURNS jsonb LANGUAGE plpgsql SET search_path=public AS $$
DECLARE _job uuid; _count integer;
BEGIN
  PERFORM require_admin();
  IF _kind NOT IN('translation','enrichment') OR _product_ids IS NULL OR cardinality(_product_ids)=0 OR cardinality(_product_ids)>50 THEN RAISE EXCEPTION 'Choose between 1 and 50 products'; END IF;
  IF _kind='translation' AND (jsonb_typeof(_target_locales)<>'array' OR jsonb_array_length(_target_locales)=0) THEN RAISE EXCEPTION 'Choose at least one translation language'; END IF;
  SELECT count(DISTINCT id) INTO _count FROM products WHERE id=ANY(_product_ids);
  IF _count<>cardinality(_product_ids) THEN RAISE EXCEPTION 'The selected products are invalid or duplicated'; END IF;
  INSERT INTO ai_jobs(kind,target_locales,selected_count,estimated_input_tokens,estimated_output_tokens,estimated_credits) VALUES(_kind,CASE WHEN _kind='translation' THEN _target_locales ELSE '[]'::jsonb END,_count,GREATEST(_estimated_input,0),GREATEST(_estimated_output,0),GREATEST(_estimated_credits,0)) RETURNING id INTO _job;
  INSERT INTO ai_job_items(job_id,product_id) SELECT _job,id FROM products WHERE id=ANY(_product_ids);
  INSERT INTO activity_logs(actor,action,entity,entity_id,details) VALUES(auth.uid(),'ai_job_approved','ai_job',_job,jsonb_build_object('kind',_kind,'products',_count,'estimated_credits',_estimated_credits));
  RETURN jsonb_build_object('id',_job,'products',_count);
END $$;

CREATE OR REPLACE FUNCTION public.control_ai_job(_job uuid,_action text) RETURNS jsonb LANGUAGE plpgsql SET search_path=public AS $$
DECLARE _status text;
BEGIN
  PERFORM require_admin(); SELECT status INTO _status FROM ai_jobs WHERE id=_job FOR UPDATE;
  IF _status IS NULL THEN RAISE EXCEPTION 'AI job not found'; END IF;
  IF _action='cancel' THEN
    UPDATE ai_jobs SET cancel_requested=true,status='cancelled',resume_at=NULL,finished_at=now(),updated_at=now() WHERE id=_job;
    UPDATE ai_job_items SET status='cancelled',updated_at=now() WHERE job_id=_job AND status='pending';
  ELSIF _action='pause' THEN UPDATE ai_jobs SET status='paused',resume_at=NULL,pause_reason='Paused by administrator',updated_at=now() WHERE id=_job AND status IN('queued','running');
  ELSIF _action='resume' THEN UPDATE ai_jobs SET status='queued',resume_at=NULL,pause_reason=NULL,cancel_requested=false,lease_token=NULL,lease_expires_at=NULL,finished_at=NULL,updated_at=now() WHERE id=_job AND status='paused';
  ELSIF _action='retry' THEN
    UPDATE ai_job_items SET status='pending',error=NULL,started_at=NULL,completed_at=NULL,updated_at=now() WHERE job_id=_job AND status IN('failed','cancelled');
    UPDATE ai_jobs SET status='queued',resume_at=NULL,pause_reason=NULL,cancel_requested=false,lease_token=NULL,lease_expires_at=NULL,finished_at=NULL,updated_at=now() WHERE id=_job;
  ELSE RAISE EXCEPTION 'Unknown AI job action'; END IF;
  RETURN jsonb_build_object('id',_job,'action',_action);
END $$;

CREATE OR REPLACE FUNCTION public.claim_ai_job_batch(_worker uuid,_limit integer DEFAULT 1) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE _job ai_jobs; _items jsonb;
BEGIN
  IF NOT pg_try_advisory_xact_lock(hashtext('cet-ai-job-worker')) THEN RETURN jsonb_build_object('claimed',false,'reason','already_running'); END IF;
  UPDATE ai_job_items i SET status='failed',error='Processing was interrupted. Review the item and retry explicitly.',updated_at=now() FROM ai_jobs j WHERE j.id=i.job_id AND i.status='processing' AND j.lease_expires_at<now();
  UPDATE ai_jobs SET status='paused',pause_reason='Processing was interrupted. Review failed items and retry explicitly.',lease_token=NULL,lease_expires_at=NULL,updated_at=now() WHERE status='running' AND lease_expires_at<now();
  SELECT * INTO _job FROM ai_jobs WHERE (status IN('queued','running') OR (status='paused' AND resume_at IS NOT NULL AND resume_at<=now())) AND NOT cancel_requested AND EXISTS(SELECT 1 FROM ai_job_items i WHERE i.job_id=ai_jobs.id AND i.status='pending') ORDER BY created_at LIMIT 1 FOR UPDATE;
  IF _job.id IS NULL THEN RETURN jsonb_build_object('claimed',false); END IF;
  UPDATE ai_jobs SET status='running',pause_reason=NULL,resume_at=NULL,lease_token=_worker,lease_expires_at=now()+interval '2 minutes',started_at=COALESCE(started_at,now()),finished_at=NULL,updated_at=now() WHERE id=_job.id;
  UPDATE ai_job_items SET status='processing',attempts=attempts+1,started_at=now(),completed_at=NULL,error=NULL,updated_at=now() WHERE id IN(SELECT id FROM ai_job_items WHERE job_id=_job.id AND status='pending' ORDER BY created_at LIMIT GREATEST(1,LEAST(_limit,2)));
  SELECT jsonb_agg(jsonb_build_object('id',id,'product_id',product_id,'attempts',attempts)) INTO _items FROM ai_job_items WHERE job_id=_job.id AND status='processing';
  RETURN jsonb_build_object('claimed',true,'job',jsonb_build_object('id',_job.id,'kind',_job.kind,'target_locales',_job.target_locales,'created_by',_job.created_by),'items',COALESCE(_items,'[]'::jsonb));
END $$;

CREATE OR REPLACE FUNCTION public.record_ai_translation(_item uuid,_worker uuid,_locale text,_title text,_description text,_input_tokens integer,_output_tokens integer) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE i ai_job_items; j ai_jobs; p products; _current jsonb; _next jsonb; _inserted boolean:=false;
BEGIN
  SELECT * INTO i FROM ai_job_items WHERE id=_item FOR UPDATE; SELECT * INTO j FROM ai_jobs WHERE id=i.job_id FOR UPDATE;
  IF i.id IS NULL OR i.status<>'processing' OR j.lease_token IS DISTINCT FROM _worker THEN RAISE EXCEPTION 'AI job lease is no longer valid' USING ERRCODE='40001'; END IF;
  INSERT INTO ai_job_item_results(item_id,locale,value,input_tokens,output_tokens) VALUES(_item,_locale,jsonb_build_object('title',_title,'description',_description),_input_tokens,_output_tokens) ON CONFLICT DO NOTHING;
  _inserted:=FOUND;
  IF _inserted THEN UPDATE ai_job_items SET input_tokens=input_tokens+GREATEST(_input_tokens,0),output_tokens=output_tokens+GREATEST(_output_tokens,0),result=result||jsonb_build_object(_locale,jsonb_build_object('title',_title,'description',_description)),updated_at=now() WHERE id=_item; END IF;
  SELECT * INTO p FROM products WHERE id=i.product_id FOR UPDATE; IF p.id IS NULL THEN RAISE EXCEPTION 'Product not found'; END IF;
  _current:=COALESCE(p.translations->_locale,'{}'::jsonb);
  IF NOT COALESCE((_current->>'approved')::boolean,false) THEN _next:=_current||jsonb_build_object('title',_title,'description',_description,'approved',false); UPDATE products SET translations=jsonb_set(p.translations,ARRAY[_locale],_next,true),updated_at=now() WHERE id=p.id; END IF;
  PERFORM ai_job_totals(j.id); RETURN jsonb_build_object('recorded',_inserted,'cancel_requested',j.cancel_requested);
END $$;

CREATE OR REPLACE FUNCTION public.complete_ai_job_item(_item uuid,_worker uuid,_result jsonb DEFAULT '{}'::jsonb) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE i ai_job_items; j ai_jobs;
BEGIN
  SELECT * INTO i FROM ai_job_items WHERE id=_item FOR UPDATE; SELECT * INTO j FROM ai_jobs WHERE id=i.job_id FOR UPDATE;
  IF i.id IS NULL OR j.lease_token IS DISTINCT FROM _worker THEN RAISE EXCEPTION 'AI job lease is no longer valid' USING ERRCODE='40001'; END IF;
  IF i.status='processing' THEN UPDATE ai_job_items SET status='completed',result=result||_result,completed_at=now(),updated_at=now(),error=NULL WHERE id=_item; END IF;
  UPDATE ai_jobs SET lease_expires_at=now()+interval '2 minutes',updated_at=now() WHERE id=j.id; PERFORM ai_job_totals(j.id);
  RETURN jsonb_build_object('status',(SELECT status FROM ai_job_items WHERE id=_item),'cancel_requested',j.cancel_requested);
END $$;

CREATE OR REPLACE FUNCTION public.fail_ai_job_item(_item uuid,_worker uuid,_error text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE i ai_job_items; j ai_jobs;
BEGIN
  SELECT * INTO i FROM ai_job_items WHERE id=_item FOR UPDATE; SELECT * INTO j FROM ai_jobs WHERE id=i.job_id FOR UPDATE;
  IF i.id IS NULL OR j.lease_token IS DISTINCT FROM _worker THEN RAISE EXCEPTION 'AI job lease is no longer valid' USING ERRCODE='40001'; END IF;
  IF i.status='processing' THEN UPDATE ai_job_items SET status='failed',error=left(_error,1000),completed_at=now(),updated_at=now() WHERE id=_item; END IF;
  PERFORM ai_job_totals(j.id); RETURN jsonb_build_object('status',(SELECT status FROM ai_job_items WHERE id=_item));
END $$;

CREATE OR REPLACE FUNCTION public.pause_ai_job(_job uuid,_worker uuid,_reason text,_resume_at timestamptz DEFAULT NULL) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
  UPDATE ai_jobs SET status='paused',pause_reason=left(_reason,1000),resume_at=_resume_at,lease_token=NULL,lease_expires_at=NULL,updated_at=now() WHERE id=_job AND lease_token=_worker;
  IF NOT FOUND THEN RAISE EXCEPTION 'AI job lease is no longer valid' USING ERRCODE='40001'; END IF;
  RETURN jsonb_build_object('status','paused');
END $$;

REVOKE ALL ON FUNCTION public.create_ai_job(text,uuid[],jsonb,integer,integer,numeric) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.create_ai_job(text,uuid[],jsonb,integer,integer,numeric) TO authenticated,service_role;
REVOKE ALL ON FUNCTION public.control_ai_job(uuid,text) FROM PUBLIC,anon; GRANT EXECUTE ON FUNCTION public.control_ai_job(uuid,text) TO authenticated,service_role;
REVOKE ALL ON FUNCTION public.claim_ai_job_batch(uuid,integer),public.record_ai_translation(uuid,uuid,text,text,text,integer,integer),public.complete_ai_job_item(uuid,uuid,jsonb),public.fail_ai_job_item(uuid,uuid,text),public.pause_ai_job(uuid,uuid,text,timestamptz) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.claim_ai_job_batch(uuid,integer),public.record_ai_translation(uuid,uuid,text,text,text,integer,integer),public.complete_ai_job_item(uuid,uuid,jsonb),public.fail_ai_job_item(uuid,uuid,text),public.pause_ai_job(uuid,uuid,text,timestamptz) TO service_role;