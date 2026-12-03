DO $$ DECLARE d text; BEGIN
  SELECT pg_get_functiondef('public.save_delivery_rule(uuid,timestamptz,jsonb)'::regprocedure) INTO d;
  d:=replace(d,'_rule_id uuid, _expected_updated_at timestamptz, _rule jsonb','_rule_id uuid DEFAULT NULL, _expected_updated_at timestamptz DEFAULT NULL, _rule jsonb DEFAULT ''{}''::jsonb');
  EXECUTE d;
  SELECT pg_get_functiondef('public.admin_orders(text,text,text,timestamptz,timestamptz,integer,integer)'::regprocedure) INTO d;
  d:=replace(d,'_q text, _status text, _type text, _from timestamptz, _to timestamptz, _page integer, _page_size integer','_q text DEFAULT '''', _status text DEFAULT ''all'', _type text DEFAULT ''all'', _from timestamptz DEFAULT NULL, _to timestamptz DEFAULT NULL, _page integer DEFAULT 1, _page_size integer DEFAULT 50');
  EXECUTE d;
  SELECT pg_get_functiondef('public.admin_update_order(uuid,timestamptz,text,numeric,boolean,text)'::regprocedure) INTO d;
  d:=replace(d,'_delivery_fee numeric, _tax_exempt boolean, _comment text','_delivery_fee numeric DEFAULT NULL, _tax_exempt boolean DEFAULT false, _comment text DEFAULT ''''');
  EXECUTE d;
  SELECT pg_get_functiondef('public.create_order(jsonb)'::regprocedure) INTO d;
  d:=replace(d,'RETURN jsonb_build_object(''id'',_order.id,''order_number'',_order.order_number,''status'',_order.status,''duplicate'',false);','RETURN jsonb_build_object(''id'',_order.id,''order_number'',_order.order_number,''status'',_order.status,''duplicate'',false);
  EXCEPTION WHEN unique_violation THEN
    SELECT * INTO _existing FROM orders WHERE user_id=auth.uid() AND idempotency_key=_key;
    IF _existing.id IS NOT NULL THEN RETURN jsonb_build_object(''id'',_existing.id,''order_number'',_existing.order_number,''status'',_existing.status,''duplicate'',true); END IF;
    RAISE;');
  EXECUTE d;
END $$;
