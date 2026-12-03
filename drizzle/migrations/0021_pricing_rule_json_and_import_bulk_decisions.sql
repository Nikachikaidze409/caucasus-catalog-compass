CREATE OR REPLACE FUNCTION public.save_pricing_rule_v2(_rule_id uuid,_expected_updated_at timestamptz,_rule jsonb) RETURNS jsonb LANGUAGE plpgsql SET search_path=public AS $$
DECLARE _result jsonb;
BEGIN
  PERFORM require_admin();
  IF jsonb_typeof(_rule)<>'object' THEN RAISE EXCEPTION 'Check the highlighted values and try again.'; END IF;
  SELECT public.save_pricing_rule(_rule_id,_expected_updated_at,_rule->>'name',_rule->>'scope',COALESCE(_rule->>'scope_value',''),NULLIF(_rule->>'min_cost','')::numeric,NULLIF(_rule->>'max_cost','')::numeric,_rule->>'method',(_rule->>'value')::numeric,_rule->>'rounding',(_rule->>'priority')::integer,COALESCE((_rule->>'active')::boolean,true),COALESCE((_rule->>'include_subcategories')::boolean,true)) INTO _result;
  RETURN _result;
END $$;
REVOKE ALL ON FUNCTION public.save_pricing_rule_v2(uuid,timestamptz,jsonb) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.save_pricing_rule_v2(uuid,timestamptz,jsonb) TO authenticated,service_role;

CREATE OR REPLACE FUNCTION public.decide_import_rows(_job uuid, _ids uuid[], _decision text, _filter text DEFAULT 'all') RETURNS jsonb LANGUAGE plpgsql SET search_path = public AS $$
DECLARE _count integer;
BEGIN
  PERFORM require_admin();
  IF _decision NOT IN ('pending','approved','rejected','excluded') THEN RAISE EXCEPTION 'Unknown import decision'; END IF;
  PERFORM 1 FROM supplier_import_jobs WHERE id = _job AND status = 'review' FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Import is not open for review'; END IF;
  UPDATE supplier_import_rows SET decision = _decision, updated_at = now()
  WHERE job_id = _job AND (COALESCE(cardinality(_ids),0)=0 OR id = ANY(_ids))
    AND (_filter = 'all' OR classification = _filter)
    AND (COALESCE(cardinality(_ids),0)>0 OR decision = 'pending')
    AND (_decision <> 'approved' OR classification NOT IN ('invalid','duplicate'));
  GET DIAGNOSTICS _count = ROW_COUNT;
  RETURN jsonb_build_object('total', _count);
END $$;