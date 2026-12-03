DO $$ DECLARE d text; BEGIN
  SELECT pg_get_functiondef('public.save_delivery_rule(uuid,timestamptz,jsonb)'::regprocedure) INTO d;
  d:=replace(d,'_rule_id uuid, _expected_updated_at timestamp with time zone, _rule jsonb','_rule_id uuid DEFAULT NULL, _expected_updated_at timestamp with time zone DEFAULT NULL, _rule jsonb DEFAULT ''{}''::jsonb');
  EXECUTE d;
  SELECT pg_get_functiondef('public.admin_orders(text,text,text,timestamptz,timestamptz,integer,integer)'::regprocedure) INTO d;
  d:=replace(d,'_q text, _status text, _type text, _from timestamp with time zone, _to timestamp with time zone, _page integer, _page_size integer','_q text DEFAULT '''', _status text DEFAULT ''all'', _type text DEFAULT ''all'', _from timestamp with time zone DEFAULT NULL, _to timestamp with time zone DEFAULT NULL, _page integer DEFAULT 1, _page_size integer DEFAULT 50');
  EXECUTE d;
  SELECT pg_get_functiondef('public.admin_update_order(uuid,timestamptz,text,numeric,boolean,text)'::regprocedure) INTO d;
  d:=replace(d,'_delivery_fee numeric, _tax_exempt boolean, _comment text','_delivery_fee numeric DEFAULT NULL, _tax_exempt boolean DEFAULT false, _comment text DEFAULT ''''');
  EXECUTE d;
END $$;
