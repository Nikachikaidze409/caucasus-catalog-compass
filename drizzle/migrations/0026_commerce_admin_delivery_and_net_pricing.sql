CREATE OR REPLACE FUNCTION public.gross_selling_price(_amount numeric) RETURNS numeric LANGUAGE sql STABLE SET search_path=public,pg_temp AS $$
  SELECT round(_amount*CASE WHEN COALESCE((SELECT (value->>'prices_include_vat')::boolean FROM website_settings WHERE key='commerce_settings'),true) THEN 1 ELSE 1+COALESCE((SELECT (value->>'vat_rate')::numeric FROM website_settings WHERE key='commerce_settings'),18)/100 END,2)
$$;

CREATE OR REPLACE FUNCTION public.rule_price(_cost numeric, _method text, _value numeric, _rounding text) RETURNS numeric LANGUAGE sql STABLE SET search_path=public,pg_temp AS $$
  WITH raw AS (SELECT (CASE _method WHEN 'fixed_profit' THEN _cost+_value WHEN 'markup' THEN _cost*(1+_value/100) ELSE _cost/(1-_value/100) END)*CASE WHEN COALESCE((SELECT (value->>'prices_include_vat')::boolean FROM website_settings WHERE key='commerce_settings'),true) THEN 1+COALESCE((SELECT (value->>'vat_rate')::numeric FROM website_settings WHERE key='commerce_settings'),18)/100 ELSE 1 END AS p)
  SELECT CASE _rounding WHEN 'none' THEN round(p,2) WHEN 'whole' THEN ceil(p) ELSE ceil((p+1)/10)*10-1 END FROM raw
$$;

CREATE OR REPLACE FUNCTION public.pricing_profitability_summary() RETURNS jsonb LANGUAGE plpgsql STABLE SET search_path=public AS $$
DECLARE _rate numeric; _inclusive boolean;
BEGIN
  PERFORM require_admin();
  SELECT COALESCE((value->>'vat_rate')::numeric,18),COALESCE((value->>'prices_include_vat')::boolean,true) INTO _rate,_inclusive FROM website_settings WHERE key='commerce_settings';
  RETURN (SELECT jsonb_build_object('proposals',count(*),'current_value',COALESCE(sum(current_price),0),'proposed_value',COALESCE(sum(proposed_price),0),'current_gross_profit',COALESCE(sum(current_price*100/(100+_rate)-total_cost),0),'projected_gross_profit',COALESCE(sum(proposed_price*100/(100+_rate)-total_cost),0),'projected_margin',CASE WHEN sum(proposed_price)>0 THEN round(sum(proposed_price*100/(100+_rate)-total_cost)/sum(proposed_price*100/(100+_rate))*100,2) ELSE 0 END,'manual_overrides',count(*) FILTER(WHERE manual_override),'increases',count(*) FILTER(WHERE current_price IS NOT NULL AND proposed_price>current_price),'decreases',count(*) FILTER(WHERE current_price IS NOT NULL AND proposed_price<current_price)) FROM pricing_proposals WHERE status='pending');
END $$;

CREATE OR REPLACE FUNCTION public.save_commerce_settings(_settings jsonb) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE _rate numeric; _inclusive boolean; _delivery_inclusive boolean; _email text; _value jsonb;
BEGIN
  PERFORM require_admin();
  _rate:=(_settings->>'vat_rate')::numeric; _inclusive:=COALESCE((_settings->>'prices_include_vat')::boolean,true); _delivery_inclusive:=COALESCE((_settings->>'delivery_prices_include_vat')::boolean,true); _email:=lower(trim(COALESCE(_settings->>'admin_notification_email','')));
  IF _rate<0 OR _rate>100 OR position('@' IN _email)=0 OR length(_email)>255 THEN RAISE EXCEPTION 'Commerce settings are invalid'; END IF;
  _value:=jsonb_build_object('vat_rate',_rate,'prices_include_vat',_inclusive,'delivery_prices_include_vat',_delivery_inclusive,'admin_notification_email',_email);
  INSERT INTO website_settings(key,value,public) VALUES('commerce_settings',_value,false) ON CONFLICT(key) DO UPDATE SET value=EXCLUDED.value;
  UPDATE store_products sp SET price=gross_selling_price(COALESCE(mp.promo_price,mp.retail_price)),previous_price=CASE WHEN mp.promo_price IS NULL THEN NULL ELSE gross_selling_price(mp.retail_price) END FROM products mp WHERE mp.store_product_id=sp.id AND mp.status='published';
  INSERT INTO activity_logs(actor,action,entity,details) VALUES(auth.uid(),'commerce_settings_saved','settings',_value);
  RETURN _value;
END $$;

CREATE OR REPLACE FUNCTION public.save_delivery_rule(_rule_id uuid,_expected_updated_at timestamptz,_rule jsonb) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE r delivery_rules; _id uuid; _version timestamptz;
BEGIN
  PERFORM require_admin();
  IF length(trim(COALESCE(_rule->>'name','')))<2 OR COALESCE(_rule->>'customer_type','all') NOT IN('all','individual','company') OR COALESCE((_rule->>'fee')::numeric,-1)<0 THEN RAISE EXCEPTION 'Delivery rule is invalid'; END IF;
  IF _rule_id IS NULL THEN
    INSERT INTO delivery_rules(name,active,customer_type,city,region,category_id,include_subcategories,min_weight_kg,max_weight_kg,max_length_cm,max_width_cm,max_height_cm,min_order_value,max_order_value,free_above,fee,priority)
    VALUES(trim(_rule->>'name'),COALESCE((_rule->>'active')::boolean,true),COALESCE(_rule->>'customer_type','all'),trim(COALESCE(_rule->>'city','')),trim(COALESCE(_rule->>'region','')),NULLIF(_rule->>'category_id','')::uuid,COALESCE((_rule->>'include_subcategories')::boolean,true),NULLIF(_rule->>'min_weight_kg','')::numeric,NULLIF(_rule->>'max_weight_kg','')::numeric,NULLIF(_rule->>'max_length_cm','')::numeric,NULLIF(_rule->>'max_width_cm','')::numeric,NULLIF(_rule->>'max_height_cm','')::numeric,NULLIF(_rule->>'min_order_value','')::numeric,NULLIF(_rule->>'max_order_value','')::numeric,NULLIF(_rule->>'free_above','')::numeric,(_rule->>'fee')::numeric,COALESCE((_rule->>'priority')::integer,0)) RETURNING id,updated_at INTO _id,_version;
  ELSE
    SELECT * INTO r FROM delivery_rules WHERE id=_rule_id FOR UPDATE;
    IF r.id IS NULL THEN RAISE EXCEPTION 'Delivery rule not found'; END IF;
    IF r.updated_at IS DISTINCT FROM _expected_updated_at THEN RAISE EXCEPTION 'This delivery rule was changed by another administrator. Reload it before saving.' USING ERRCODE='40001'; END IF;
    UPDATE delivery_rules SET name=trim(_rule->>'name'),active=COALESCE((_rule->>'active')::boolean,true),customer_type=COALESCE(_rule->>'customer_type','all'),city=trim(COALESCE(_rule->>'city','')),region=trim(COALESCE(_rule->>'region','')),category_id=NULLIF(_rule->>'category_id','')::uuid,include_subcategories=COALESCE((_rule->>'include_subcategories')::boolean,true),min_weight_kg=NULLIF(_rule->>'min_weight_kg','')::numeric,max_weight_kg=NULLIF(_rule->>'max_weight_kg','')::numeric,max_length_cm=NULLIF(_rule->>'max_length_cm','')::numeric,max_width_cm=NULLIF(_rule->>'max_width_cm','')::numeric,max_height_cm=NULLIF(_rule->>'max_height_cm','')::numeric,min_order_value=NULLIF(_rule->>'min_order_value','')::numeric,max_order_value=NULLIF(_rule->>'max_order_value','')::numeric,free_above=NULLIF(_rule->>'free_above','')::numeric,fee=(_rule->>'fee')::numeric,priority=COALESCE((_rule->>'priority')::integer,0),updated_at=clock_timestamp() WHERE id=_rule_id RETURNING id,updated_at INTO _id,_version;
  END IF;
  RETURN jsonb_build_object('id',_id,'updated_at',_version);
END $$;

CREATE OR REPLACE FUNCTION public.admin_customers(_type text,_q text,_status text,_page integer) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE _total integer;
BEGIN
  PERFORM require_admin();
  SELECT count(*) INTO _total FROM profiles p LEFT JOIN auth.users u ON u.id=p.id WHERE (_type='all' OR p.account_type=_type) AND (_status='all' OR p.account_status=_status OR (_status='pending_corporate' AND p.account_type='company' AND NOT p.corporate_approved)) AND (_q='' OR lower(concat_ws(' ',p.first_name,p.last_name,p.company_name,p.company_id,p.phone,u.email)) LIKE '%'||lower(_q)||'%');
  RETURN jsonb_build_object('total',_total,'items',COALESCE((SELECT jsonb_agg(x) FROM(SELECT p.id,p.first_name,p.last_name,p.phone,p.account_type,p.company_name,p.company_id,p.address,p.corporate_approved,p.account_status,p.commercial_conditions,p.internal_notes,p.created_at,p.updated_at,u.email,(SELECT count(*) FROM orders o WHERE o.user_id=p.id) AS order_count,(SELECT COALESCE(sum(o.grand_total),0) FROM orders o WHERE o.user_id=p.id AND o.status<>'cancelled') AS total_order_value,(SELECT count(*) FROM orders o WHERE o.user_id=p.id AND o.status IN('confirmed','awaiting_payment','paid','preparing','ready_for_pickup','shipped','delivered')) AS outstanding_orders FROM profiles p LEFT JOIN auth.users u ON u.id=p.id WHERE (_type='all' OR p.account_type=_type) AND (_status='all' OR p.account_status=_status OR (_status='pending_corporate' AND p.account_type='company' AND NOT p.corporate_approved)) AND (_q='' OR lower(concat_ws(' ',p.first_name,p.last_name,p.company_name,p.company_id,p.phone,u.email)) LIKE '%'||lower(_q)||'%') ORDER BY p.created_at DESC LIMIT 50 OFFSET GREATEST(0,_page-1)*50)x),'[]'::jsonb));
END $$;

CREATE OR REPLACE FUNCTION public.admin_update_customer(_customer uuid,_expected_updated_at timestamptz,_data jsonb) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE p profiles; _version timestamptz;
BEGIN
  PERFORM require_admin();
  SELECT * INTO p FROM profiles WHERE id=_customer FOR UPDATE;
  IF p.id IS NULL THEN RAISE EXCEPTION 'Customer not found'; END IF;
  IF p.updated_at IS DISTINCT FROM _expected_updated_at THEN RAISE EXCEPTION 'This customer was changed by another administrator. Reload it before saving.' USING ERRCODE='40001'; END IF;
  IF COALESCE(_data->>'account_status','active') NOT IN('active','suspended') THEN RAISE EXCEPTION 'Invalid account status'; END IF;
  UPDATE profiles SET first_name=trim(COALESCE(_data->>'first_name',p.first_name)),last_name=trim(COALESCE(_data->>'last_name',p.last_name)),phone=trim(COALESCE(_data->>'phone',p.phone)),company_name=trim(COALESCE(_data->>'company_name',p.company_name)),company_id=trim(COALESCE(_data->>'company_id',p.company_id)),address=trim(COALESCE(_data->>'address',p.address)),corporate_approved=p.account_type='company' AND COALESCE((_data->>'corporate_approved')::boolean,false),account_status=COALESCE(_data->>'account_status','active'),commercial_conditions=COALESCE(_data->>'commercial_conditions',''),internal_notes=COALESCE(_data->>'internal_notes',''),updated_at=clock_timestamp() WHERE id=_customer RETURNING updated_at INTO _version;
  INSERT INTO activity_logs(actor,action,entity,entity_id,details) VALUES(auth.uid(),'customer_updated','profile',_customer,jsonb_build_object('corporate_approved',_data->>'corporate_approved','account_status',_data->>'account_status'));
  RETURN jsonb_build_object('id',_customer,'updated_at',_version);
END $$;

CREATE OR REPLACE FUNCTION public.admin_orders(_q text,_status text,_type text,_from timestamptz,_to timestamptz,_page integer,_page_size integer) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE _total integer; _size integer:=LEAST(1000,GREATEST(1,_page_size));
BEGIN
  PERFORM require_admin();
  SELECT count(*) INTO _total FROM orders o WHERE (_status='all' OR o.status=_status) AND (_type='all' OR o.customer_type=_type) AND (_from IS NULL OR o.created_at>=_from) AND (_to IS NULL OR o.created_at<_to) AND (_q='' OR lower(concat_ws(' ',o.order_number,o.customer_snapshot->>'contact_person',o.customer_snapshot->>'email',o.customer_snapshot->>'company_name',o.customer_snapshot->>'company_id')) LIKE '%'||lower(_q)||'%');
  RETURN jsonb_build_object('total',_total,'items',COALESCE((SELECT jsonb_agg(x) FROM(SELECT o.id,o.order_number,o.status,o.payment_status,o.customer_type,o.customer_snapshot,o.delivery_snapshot,o.delivery_method,o.delivery_fee,o.delivery_fee_confirmed,o.subtotal,o.subtotal_net,o.discount_total,o.net_total,o.vat_rate,o.vat_total,o.grand_total,o.paid_total,o.expected_gross_profit,o.created_at,o.updated_at,(SELECT COALESCE(sum(quantity),0) FROM order_items WHERE order_id=o.id) AS item_count FROM orders o WHERE (_status='all' OR o.status=_status) AND (_type='all' OR o.customer_type=_type) AND (_from IS NULL OR o.created_at>=_from) AND (_to IS NULL OR o.created_at<_to) AND (_q='' OR lower(concat_ws(' ',o.order_number,o.customer_snapshot->>'contact_person',o.customer_snapshot->>'email',o.customer_snapshot->>'company_name',o.customer_snapshot->>'company_id')) LIKE '%'||lower(_q)||'%') ORDER BY o.created_at DESC LIMIT _size OFFSET GREATEST(0,_page-1)*_size)x),'[]'::jsonb));
END $$;

CREATE OR REPLACE FUNCTION public.admin_order(_order uuid) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE o orders;
BEGIN
  PERFORM require_admin(); SELECT * INTO o FROM orders WHERE id=_order; IF o.id IS NULL THEN RAISE EXCEPTION 'Order not found'; END IF;
  RETURN jsonb_build_object('order',to_jsonb(o),'items',(SELECT COALESCE(jsonb_agg(to_jsonb(i) ORDER BY i.id),'[]'::jsonb) FROM order_items i WHERE i.order_id=o.id),'events',(SELECT COALESCE(jsonb_agg(to_jsonb(e) ORDER BY e.created_at),'[]'::jsonb) FROM order_events e WHERE e.order_id=o.id),'comments',(SELECT COALESCE(jsonb_agg(to_jsonb(c) ORDER BY c.created_at),'[]'::jsonb) FROM order_comments c WHERE c.order_id=o.id),'payments',(SELECT COALESCE(jsonb_agg(to_jsonb(p) ORDER BY p.created_at),'[]'::jsonb) FROM order_payments p WHERE p.order_id=o.id));
END $$;

CREATE OR REPLACE FUNCTION public.admin_update_order(_order uuid,_expected_updated_at timestamptz,_status text,_delivery_fee numeric,_tax_exempt boolean,_comment text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE o orders; _version timestamptz; _subnet numeric; _delivery_net numeric; _cost numeric;
BEGIN
  PERFORM require_admin();
  SELECT * INTO o FROM orders WHERE id=_order FOR UPDATE; IF o.id IS NULL THEN RAISE EXCEPTION 'Order not found'; END IF;
  IF o.updated_at IS DISTINCT FROM _expected_updated_at THEN RAISE EXCEPTION 'This order was changed by another administrator. Reload it before saving.' USING ERRCODE='40001'; END IF;
  IF _status NOT IN('new','under_review','confirmed','awaiting_payment','paid','preparing','ready_for_pickup','shipped','delivered','completed','cancelled') THEN RAISE EXCEPTION 'Invalid order status'; END IF;
  IF (_delivery_fee IS DISTINCT FROM o.delivery_fee OR _tax_exempt IS DISTINCT FROM o.tax_exempt) AND o.status NOT IN('new','under_review') THEN RAISE EXCEPTION 'Delivery and tax can only be adjusted before confirmation'; END IF;
  IF _delivery_fee IS NOT NULL AND _delivery_fee<0 THEN RAISE EXCEPTION 'Delivery fee cannot be negative'; END IF;
  UPDATE order_items SET net_selling_price=CASE WHEN _tax_exempt THEN selling_price ELSE round(selling_price*100/(100+vat_rate),2) END,vat_amount=CASE WHEN _tax_exempt THEN 0 ELSE round(line_total-selling_price*100/(100+vat_rate)*quantity,2) END,expected_gross_profit=CASE WHEN purchase_cost IS NULL THEN NULL ELSE round((CASE WHEN _tax_exempt THEN selling_price ELSE selling_price*100/(100+vat_rate) END-purchase_cost)*quantity,2) END WHERE order_id=o.id;
  SELECT COALESCE(sum(net_selling_price*quantity),0),sum(purchase_cost*quantity) INTO _subnet,_cost FROM order_items WHERE order_id=o.id;
  _delivery_net:=CASE WHEN _delivery_fee IS NULL THEN NULL WHEN _tax_exempt THEN _delivery_fee ELSE round(_delivery_fee*100/(100+o.vat_rate),2) END;
  UPDATE orders SET status=_status,delivery_fee=_delivery_fee,delivery_net=_delivery_net,delivery_fee_confirmed=delivery_method='pickup' OR _delivery_fee IS NOT NULL,tax_exempt=_tax_exempt,subtotal_net=round(_subnet,2),net_total=round(_subnet+COALESCE(_delivery_net,0),2),vat_total=round(subtotal-_subnet+COALESCE(_delivery_fee-_delivery_net,0),2),grand_total=round(subtotal+COALESCE(_delivery_fee,0),2),expected_gross_profit=CASE WHEN internal_purchase_cost IS NULL THEN NULL ELSE round(_subnet-internal_purchase_cost,2) END,updated_at=clock_timestamp(),confirmed_at=CASE WHEN _status='confirmed' AND confirmed_at IS NULL THEN now() ELSE confirmed_at END,completed_at=CASE WHEN _status='completed' AND completed_at IS NULL THEN now() ELSE completed_at END,cancelled_at=CASE WHEN _status='cancelled' AND cancelled_at IS NULL THEN now() ELSE cancelled_at END WHERE id=o.id RETURNING updated_at INTO _version;
  IF length(trim(COALESCE(_comment,'')))>0 THEN INSERT INTO order_comments(order_id,author,comment) VALUES(o.id,auth.uid(),trim(_comment)); END IF;
  INSERT INTO order_events(order_id,actor,event_type,from_status,to_status,comment,metadata,visible_to_customer) VALUES(o.id,auth.uid(),'order_updated',o.status,_status,'',jsonb_build_object('delivery_fee',_delivery_fee,'tax_exempt',_tax_exempt),true);
  INSERT INTO activity_logs(actor,action,entity,entity_id,details) VALUES(auth.uid(),'order_updated','order',o.id,jsonb_build_object('from',o.status,'to',_status));
  RETURN jsonb_build_object('id',o.id,'updated_at',_version,'status',_status);
END $$;

CREATE OR REPLACE FUNCTION public.admin_record_payment(_order uuid,_expected_updated_at timestamptz,_amount numeric,_method text,_reference text,_note text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE o orders; _paid numeric; _payment_status text; _version timestamptz;
BEGIN
  PERFORM require_admin(); IF _amount<=0 THEN RAISE EXCEPTION 'Payment amount must be positive'; END IF;
  SELECT * INTO o FROM orders WHERE id=_order FOR UPDATE; IF o.id IS NULL THEN RAISE EXCEPTION 'Order not found'; END IF;
  IF o.updated_at IS DISTINCT FROM _expected_updated_at THEN RAISE EXCEPTION 'This order was changed by another administrator. Reload it before saving.' USING ERRCODE='40001'; END IF;
  INSERT INTO order_payments(order_id,amount,method,reference,note,recorded_by) VALUES(o.id,_amount,left(COALESCE(_method,''),100),left(COALESCE(_reference,''),200),left(COALESCE(_note,''),2000),auth.uid());
  SELECT COALESCE(sum(amount),0) INTO _paid FROM order_payments WHERE order_id=o.id;
  _payment_status:=CASE WHEN _paid>=o.grand_total AND o.grand_total>0 THEN 'paid' WHEN _paid>0 THEN 'partially_paid' ELSE 'unpaid' END;
  UPDATE orders SET paid_total=_paid,payment_status=_payment_status,paid_at=CASE WHEN _payment_status='paid' AND paid_at IS NULL THEN now() ELSE paid_at END,updated_at=clock_timestamp() WHERE id=o.id RETURNING updated_at INTO _version;
  INSERT INTO order_events(order_id,actor,event_type,to_status,metadata,visible_to_customer) VALUES(o.id,auth.uid(),'payment_recorded',o.status,jsonb_build_object('amount',_amount,'method',_method),true);
  RETURN jsonb_build_object('id',o.id,'updated_at',_version,'paid_total',_paid,'payment_status',_payment_status);
END $$;

CREATE OR REPLACE FUNCTION public.sales_dashboard(_from timestamptz,_to timestamptz) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public,pg_temp AS $$
BEGIN
  PERFORM require_admin();
  RETURN jsonb_build_object('total_orders',(SELECT count(*) FROM orders o WHERE o.created_at>=_from AND o.created_at<_to),'new_orders',(SELECT count(*) FROM orders o WHERE o.status='new' AND o.created_at>=_from AND o.created_at<_to),'confirmed_orders',(SELECT count(*) FROM orders o WHERE o.status IN('confirmed','awaiting_payment','paid','preparing','ready_for_pickup','shipped','delivered','completed') AND o.created_at>=_from AND o.created_at<_to),'completed_orders',(SELECT count(*) FROM orders o WHERE o.status='completed' AND o.created_at>=_from AND o.created_at<_to),'cancelled_orders',(SELECT count(*) FROM orders o WHERE o.status='cancelled' AND o.created_at>=_from AND o.created_at<_to),'submitted_order_value',(SELECT COALESCE(sum(o.grand_total),0) FROM orders o WHERE o.status<>'cancelled' AND o.created_at>=_from AND o.created_at<_to),'confirmed_sales_value',(SELECT COALESCE(sum(o.grand_total),0) FROM orders o WHERE o.status IN('confirmed','awaiting_payment','paid','preparing','ready_for_pickup','shipped','delivered','completed') AND o.created_at>=_from AND o.created_at<_to),'received_payments',(SELECT COALESCE(sum(p.amount),0) FROM order_payments p JOIN orders o ON o.id=p.order_id WHERE p.created_at>=_from AND p.created_at<_to),'recognized_revenue_net',(SELECT COALESCE(sum(o.net_total),0) FROM orders o WHERE o.status='completed' AND o.created_at>=_from AND o.created_at<_to),'average_order_value',(SELECT COALESCE(avg(o.grand_total),0) FROM orders o WHERE o.status<>'cancelled' AND o.created_at>=_from AND o.created_at<_to),'expected_gross_profit',(SELECT COALESCE(sum(o.expected_gross_profit),0) FROM orders o WHERE o.status IN('confirmed','awaiting_payment','paid','preparing','ready_for_pickup','shipped','delivered','completed') AND o.created_at>=_from AND o.created_at<_to),'expected_gross_margin',(SELECT CASE WHEN sum(o.subtotal_net)>0 THEN round(sum(o.expected_gross_profit)/sum(o.subtotal_net)*100,2) ELSE 0 END FROM orders o WHERE o.status IN('confirmed','awaiting_payment','paid','preparing','ready_for_pickup','shipped','delivered','completed') AND o.created_at>=_from AND o.created_at<_to),'retail_orders',(SELECT count(*) FROM orders o WHERE o.customer_type='individual' AND o.created_at>=_from AND o.created_at<_to),'corporate_orders',(SELECT count(*) FROM orders o WHERE o.customer_type='company' AND o.created_at>=_from AND o.created_at<_to),'best_selling',(SELECT COALESCE(jsonb_agg(x),'[]'::jsonb) FROM(SELECT i.product_name,i.model,sum(i.quantity) AS quantity,sum(i.line_total) AS value FROM order_items i JOIN orders o ON o.id=i.order_id WHERE o.status<>'cancelled' AND o.created_at>=_from AND o.created_at<_to GROUP BY i.product_name,i.model ORDER BY sum(i.quantity) DESC,sum(i.line_total) DESC LIMIT 10)x));
END $$;

DO $$ DECLARE d text; BEGIN
  SELECT pg_get_functiondef('public.publish_master_product(uuid)'::regprocedure) INTO d;
  d:=replace(d,'COALESCE(p.promo_price, p.retail_price)','public.gross_selling_price(COALESCE(p.promo_price, p.retail_price))');
  d:=replace(d,'CASE WHEN p.promo_price IS NULL THEN NULL ELSE p.retail_price END','CASE WHEN p.promo_price IS NULL THEN NULL ELSE public.gross_selling_price(p.retail_price) END');
  EXECUTE d;
  SELECT pg_get_functiondef('public.save_product(uuid,timestamptz,jsonb)'::regprocedure) INTO d;
  d:=replace(d,'_additional numeric;','_additional numeric; _weight numeric; _length numeric; _width numeric; _height numeric;');
  d:=replace(d,'_category:=NULLIF(_data->>''category_id'','''')::uuid;','_weight:=NULLIF(_data->>''weight_kg'','''')::numeric; _length:=NULLIF(_data->>''length_cm'','''')::numeric; _width:=NULLIF(_data->>''width_cm'','''')::numeric; _height:=NULLIF(_data->>''height_cm'','''')::numeric; _category:=NULLIF(_data->>''category_id'','''')::uuid;');
  d:=replace(d,'IF _additional<0 OR','IF _additional<0 OR COALESCE(_weight,0)<0 OR COALESCE(_length,0)<0 OR COALESCE(_width,0)<0 OR COALESCE(_height,0)<0 OR');
  d:=replace(d,'UPDATE products SET title=_title,','UPDATE products SET weight_kg=_weight,length_cm=_length,width_cm=_width,height_cm=_height,title=_title,');
  EXECUTE d;
END $$;

REVOKE ALL ON FUNCTION public.gross_selling_price(numeric),public.save_commerce_settings(jsonb),public.save_delivery_rule(uuid,timestamptz,jsonb),public.admin_customers(text,text,text,integer),public.admin_update_customer(uuid,timestamptz,jsonb),public.admin_orders(text,text,text,timestamptz,timestamptz,integer,integer),public.admin_order(uuid),public.admin_update_order(uuid,timestamptz,text,numeric,boolean,text),public.admin_record_payment(uuid,timestamptz,numeric,text,text,text),public.sales_dashboard(timestamptz,timestamptz) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.save_commerce_settings(jsonb),public.save_delivery_rule(uuid,timestamptz,jsonb),public.admin_customers(text,text,text,integer),public.admin_update_customer(uuid,timestamptz,jsonb),public.admin_orders(text,text,text,timestamptz,timestamptz,integer,integer),public.admin_order(uuid),public.admin_update_order(uuid,timestamptz,text,numeric,boolean,text),public.admin_record_payment(uuid,timestamptz,numeric,text,text,text),public.sales_dashboard(timestamptz,timestamptz) TO authenticated,service_role;
