CREATE SEQUENCE public.order_number_seq START 1;

ALTER TABLE public.profiles
  ADD COLUMN corporate_approved boolean NOT NULL DEFAULT false,
  ADD COLUMN account_status text NOT NULL DEFAULT 'active' CHECK (account_status IN ('active','suspended')),
  ADD COLUMN commercial_conditions text NOT NULL DEFAULT '',
  ADD COLUMN internal_notes text NOT NULL DEFAULT '',
  ADD COLUMN updated_at timestamptz NOT NULL DEFAULT now();
REVOKE UPDATE ON public.profiles FROM authenticated;
GRANT UPDATE(first_name,last_name,phone,company_name,company_id,address) ON public.profiles TO authenticated;

ALTER TABLE public.products
  ADD COLUMN weight_kg numeric(10,3),
  ADD COLUMN length_cm numeric(10,2),
  ADD COLUMN width_cm numeric(10,2),
  ADD COLUMN height_cm numeric(10,2),
  ADD CONSTRAINT product_weight_positive CHECK (weight_kg IS NULL OR weight_kg >= 0),
  ADD CONSTRAINT product_dimensions_positive CHECK ((length_cm IS NULL OR length_cm >= 0) AND (width_cm IS NULL OR width_cm >= 0) AND (height_cm IS NULL OR height_cm >= 0));

CREATE TABLE public.cart_items (
  user_id uuid NOT NULL,
  product_id uuid NOT NULL REFERENCES public.store_products(id) ON DELETE CASCADE,
  quantity integer NOT NULL CHECK (quantity BETWEEN 1 AND 99),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY(user_id,product_id)
);
GRANT SELECT,INSERT,UPDATE,DELETE ON public.cart_items TO authenticated;
GRANT ALL ON public.cart_items TO service_role;
ALTER TABLE public.cart_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY own_cart_items ON public.cart_items FOR ALL TO authenticated USING(auth.uid()=user_id) WITH CHECK(auth.uid()=user_id);

CREATE TABLE public.customer_addresses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  label text NOT NULL DEFAULT '',
  contact_person text NOT NULL DEFAULT '',
  phone text NOT NULL DEFAULT '',
  city text NOT NULL DEFAULT '',
  region text NOT NULL DEFAULT '',
  address text NOT NULL,
  is_default boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT,INSERT,UPDATE,DELETE ON public.customer_addresses TO authenticated;
GRANT ALL ON public.customer_addresses TO service_role;
ALTER TABLE public.customer_addresses ENABLE ROW LEVEL SECURITY;
CREATE POLICY own_addresses ON public.customer_addresses FOR ALL TO authenticated USING(auth.uid()=user_id) WITH CHECK(auth.uid()=user_id);

CREATE TABLE public.delivery_rules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  active boolean NOT NULL DEFAULT true,
  customer_type text NOT NULL DEFAULT 'all' CHECK(customer_type IN ('all','individual','company')),
  city text NOT NULL DEFAULT '',
  region text NOT NULL DEFAULT '',
  category_id uuid REFERENCES public.categories(id) ON DELETE SET NULL,
  include_subcategories boolean NOT NULL DEFAULT true,
  min_weight_kg numeric(10,3),
  max_weight_kg numeric(10,3),
  max_length_cm numeric(10,2),
  max_width_cm numeric(10,2),
  max_height_cm numeric(10,2),
  min_order_value numeric(12,2),
  max_order_value numeric(12,2),
  free_above numeric(12,2),
  fee numeric(12,2) NOT NULL CHECK(fee>=0),
  priority integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK(min_weight_kg IS NULL OR min_weight_kg>=0),
  CHECK(max_weight_kg IS NULL OR max_weight_kg>=0),
  CHECK(min_order_value IS NULL OR min_order_value>=0),
  CHECK(max_order_value IS NULL OR max_order_value>=0),
  CHECK(free_above IS NULL OR free_above>=0)
);
GRANT SELECT,INSERT,UPDATE,DELETE ON public.delivery_rules TO authenticated;
GRANT ALL ON public.delivery_rules TO service_role;
ALTER TABLE public.delivery_rules ENABLE ROW LEVEL SECURITY;
CREATE POLICY admin_delivery_rules ON public.delivery_rules FOR ALL TO authenticated USING(public.has_role(auth.uid(),'admin')) WITH CHECK(public.has_role(auth.uid(),'admin'));

CREATE TABLE public.orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number text NOT NULL UNIQUE,
  user_id uuid NOT NULL,
  idempotency_key uuid NOT NULL,
  locale text NOT NULL CHECK(locale IN ('ka','en','ru')),
  customer_type text NOT NULL CHECK(customer_type IN ('individual','company')),
  customer_snapshot jsonb NOT NULL,
  delivery_snapshot jsonb NOT NULL,
  delivery_method text NOT NULL CHECK(delivery_method IN ('delivery','pickup')),
  delivery_rule_id uuid REFERENCES public.delivery_rules(id) ON DELETE SET NULL,
  delivery_fee numeric(12,2),
  delivery_net numeric(12,2),
  delivery_fee_confirmed boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'new' CHECK(status IN ('new','under_review','confirmed','awaiting_payment','paid','preparing','ready_for_pickup','shipped','delivered','completed','cancelled')),
  payment_status text NOT NULL DEFAULT 'unpaid' CHECK(payment_status IN ('unpaid','partially_paid','paid','refunded')),
  paid_total numeric(12,2) NOT NULL DEFAULT 0,
  currency text NOT NULL DEFAULT 'GEL',
  prices_include_vat boolean NOT NULL,
  vat_rate numeric(6,3) NOT NULL,
  tax_exempt boolean NOT NULL DEFAULT false,
  subtotal numeric(12,2) NOT NULL,
  subtotal_net numeric(12,2) NOT NULL,
  discount_total numeric(12,2) NOT NULL,
  net_total numeric(12,2) NOT NULL,
  vat_total numeric(12,2) NOT NULL,
  grand_total numeric(12,2) NOT NULL,
  internal_purchase_cost numeric(12,2),
  expected_gross_profit numeric(12,2),
  customer_comment text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  confirmed_at timestamptz,
  paid_at timestamptz,
  completed_at timestamptz,
  cancelled_at timestamptz,
  UNIQUE(user_id,idempotency_key)
);
GRANT SELECT ON public.orders TO authenticated;
GRANT ALL ON public.orders TO service_role;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
CREATE POLICY own_orders_read ON public.orders FOR SELECT TO authenticated USING(auth.uid()=user_id OR public.has_role(auth.uid(),'admin'));

CREATE TABLE public.order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  product_id uuid REFERENCES public.store_products(id) ON DELETE SET NULL,
  product_name text NOT NULL,
  model text NOT NULL,
  sku text NOT NULL,
  image_url text NOT NULL DEFAULT '',
  quantity integer NOT NULL CHECK(quantity BETWEEN 1 AND 99),
  base_price numeric(12,2) NOT NULL,
  selling_price numeric(12,2) NOT NULL,
  net_selling_price numeric(12,2) NOT NULL,
  discount_amount numeric(12,2) NOT NULL,
  vat_rate numeric(6,3) NOT NULL,
  vat_amount numeric(12,2) NOT NULL,
  line_total numeric(12,2) NOT NULL,
  purchase_cost numeric(12,2),
  expected_gross_profit numeric(12,2)
);
GRANT SELECT ON public.order_items TO authenticated;
GRANT ALL ON public.order_items TO service_role;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY own_order_items_read ON public.order_items FOR SELECT TO authenticated USING(EXISTS(SELECT 1 FROM public.orders o WHERE o.id=order_id AND (o.user_id=auth.uid() OR public.has_role(auth.uid(),'admin'))));

CREATE TABLE public.order_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  actor uuid,
  event_type text NOT NULL,
  from_status text,
  to_status text,
  comment text NOT NULL DEFAULT '',
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  visible_to_customer boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.order_events TO authenticated;
GRANT ALL ON public.order_events TO service_role;
ALTER TABLE public.order_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY own_order_events_read ON public.order_events FOR SELECT TO authenticated USING((visible_to_customer AND EXISTS(SELECT 1 FROM public.orders o WHERE o.id=order_id AND o.user_id=auth.uid())) OR public.has_role(auth.uid(),'admin'));

CREATE TABLE public.order_comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  author uuid,
  comment text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT,INSERT ON public.order_comments TO authenticated;
GRANT ALL ON public.order_comments TO service_role;
ALTER TABLE public.order_comments ENABLE ROW LEVEL SECURITY;
CREATE POLICY admin_order_comments ON public.order_comments FOR ALL TO authenticated USING(public.has_role(auth.uid(),'admin')) WITH CHECK(public.has_role(auth.uid(),'admin'));

CREATE TABLE public.order_payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  amount numeric(12,2) NOT NULL CHECK(amount>0),
  method text NOT NULL DEFAULT '',
  reference text NOT NULL DEFAULT '',
  note text NOT NULL DEFAULT '',
  recorded_by uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT,INSERT ON public.order_payments TO authenticated;
GRANT ALL ON public.order_payments TO service_role;
ALTER TABLE public.order_payments ENABLE ROW LEVEL SECURITY;
CREATE POLICY admin_order_payments ON public.order_payments FOR ALL TO authenticated USING(public.has_role(auth.uid(),'admin')) WITH CHECK(public.has_role(auth.uid(),'admin'));

CREATE INDEX orders_user_created_idx ON public.orders(user_id,created_at DESC);
CREATE INDEX orders_status_created_idx ON public.orders(status,created_at DESC);
CREATE INDEX order_items_order_idx ON public.order_items(order_id);
CREATE INDEX order_items_product_idx ON public.order_items(product_id);
CREATE INDEX order_events_order_idx ON public.order_events(order_id,created_at);
CREATE INDEX delivery_rules_match_idx ON public.delivery_rules(active,customer_type,priority DESC);

INSERT INTO public.website_settings(key,value,public) VALUES('commerce_settings',jsonb_build_object('vat_rate',18,'prices_include_vat',true,'delivery_prices_include_vat',true,'admin_notification_email','mariam@caucasustrading.com'),false) ON CONFLICT(key) DO NOTHING;

CREATE OR REPLACE FUNCTION public.touch_customer_profile() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$ BEGIN IF NEW IS DISTINCT FROM OLD THEN NEW.updated_at=clock_timestamp(); END IF; RETURN NEW; END $$;
CREATE TRIGGER customer_profile_version BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.touch_customer_profile();

CREATE OR REPLACE FUNCTION public.merge_guest_cart(_items jsonb) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE x jsonb; _product uuid; _quantity integer; _count integer:=0;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Authentication required' USING ERRCODE='42501'; END IF;
  IF jsonb_typeof(_items)<>'array' OR jsonb_array_length(_items)>100 THEN RAISE EXCEPTION 'Invalid cart'; END IF;
  FOR x IN SELECT value FROM jsonb_array_elements(_items) LOOP
    _product:=NULLIF(x->>'product_id','')::uuid; _quantity:=(x->>'quantity')::integer;
    IF _product IS NULL OR _quantity NOT BETWEEN 1 AND 99 THEN RAISE EXCEPTION 'Invalid cart item'; END IF;
    IF EXISTS(SELECT 1 FROM store_products WHERE id=_product AND status='published' AND NOT is_preview) THEN
      INSERT INTO cart_items(user_id,product_id,quantity) VALUES(auth.uid(),_product,_quantity)
      ON CONFLICT(user_id,product_id) DO UPDATE SET quantity=LEAST(99,cart_items.quantity+EXCLUDED.quantity),updated_at=clock_timestamp();
      _count:=_count+1;
    END IF;
  END LOOP;
  RETURN jsonb_build_object('merged',_count);
END $$;

CREATE OR REPLACE FUNCTION public.calculate_delivery_fee(_items jsonb,_method text,_city text,_region text,_subtotal numeric) RETURNS numeric LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE r delivery_rules; p profiles; x jsonb; _ok boolean; _rate numeric; _inclusive boolean;
BEGIN
  IF _method='pickup' THEN RETURN 0; END IF;
  IF _method<>'delivery' THEN RAISE EXCEPTION 'Invalid delivery method'; END IF;
  IF auth.uid() IS NOT NULL THEN SELECT * INTO p FROM profiles WHERE id=auth.uid(); END IF;
  FOR r IN SELECT * FROM delivery_rules WHERE active ORDER BY priority DESC,created_at,id LOOP
    IF r.customer_type<>'all' AND r.customer_type<>COALESCE(p.account_type,'individual') THEN CONTINUE; END IF;
    IF r.city<>'' AND lower(trim(r.city))<>lower(trim(COALESCE(_city,''))) THEN CONTINUE; END IF;
    IF r.region<>'' AND lower(trim(r.region))<>lower(trim(COALESCE(_region,''))) THEN CONTINUE; END IF;
    IF r.min_order_value IS NOT NULL AND _subtotal<r.min_order_value THEN CONTINUE; END IF;
    IF r.max_order_value IS NOT NULL AND _subtotal>r.max_order_value THEN CONTINUE; END IF;
    _ok:=true;
    FOR x IN SELECT value FROM jsonb_array_elements(_items) LOOP
      IF NOT EXISTS(SELECT 1 FROM store_products sp LEFT JOIN products mp ON mp.store_product_id=sp.id WHERE sp.id=(x->>'product_id')::uuid
        AND (r.category_id IS NULL OR EXISTS(WITH RECURSIVE lineage AS (SELECT c.id,c.parent_id FROM categories c WHERE c.id=sp.category_id UNION ALL SELECT c.id,c.parent_id FROM categories c JOIN lineage l ON c.id=l.parent_id) SELECT 1 FROM lineage l WHERE l.id=r.category_id AND (r.include_subcategories OR l.id=sp.category_id)))
        AND (r.min_weight_kg IS NULL OR (mp.weight_kg IS NOT NULL AND mp.weight_kg>=r.min_weight_kg))
        AND (r.max_weight_kg IS NULL OR (mp.weight_kg IS NOT NULL AND mp.weight_kg<=r.max_weight_kg))
        AND (r.max_length_cm IS NULL OR (mp.length_cm IS NOT NULL AND mp.length_cm<=r.max_length_cm))
        AND (r.max_width_cm IS NULL OR (mp.width_cm IS NOT NULL AND mp.width_cm<=r.max_width_cm))
        AND (r.max_height_cm IS NULL OR (mp.height_cm IS NOT NULL AND mp.height_cm<=r.max_height_cm))) THEN _ok:=false; EXIT; END IF;
    END LOOP;
    IF _ok THEN
      IF r.free_above IS NOT NULL AND _subtotal>=r.free_above THEN RETURN 0; END IF;
      SELECT COALESCE((value->>'vat_rate')::numeric,18),COALESCE((value->>'delivery_prices_include_vat')::boolean,true) INTO _rate,_inclusive FROM website_settings WHERE key='commerce_settings';
      RETURN round(CASE WHEN _inclusive THEN r.fee ELSE r.fee*(1+_rate/100) END,2);
    END IF;
  END LOOP;
  RETURN NULL;
END $$;

CREATE OR REPLACE FUNCTION public.quote_cart(_items jsonb,_locale text,_delivery_method text DEFAULT 'pickup',_city text DEFAULT '',_region text DEFAULT '') RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE x jsonb; sp store_products; mp products; p profiles; b text; tr text; _quantity integer; _gross numeric; _base numeric; _line numeric; _net numeric; _vat numeric; _lines jsonb:='[]'::jsonb; _subtotal numeric:=0; _subnet numeric:=0; _discount numeric:=0; _rate numeric; _inclusive boolean; _delivery numeric; _delivery_net numeric; _delivery_vat numeric:=0; _seen uuid[]:='{}';
BEGIN
  IF jsonb_typeof(_items)<>'array' OR jsonb_array_length(_items)=0 OR jsonb_array_length(_items)>100 THEN RAISE EXCEPTION 'Invalid cart'; END IF;
  IF _locale NOT IN ('ka','en','ru') THEN RAISE EXCEPTION 'Invalid language'; END IF;
  SELECT COALESCE((value->>'vat_rate')::numeric,18),COALESCE((value->>'prices_include_vat')::boolean,true) INTO _rate,_inclusive FROM website_settings WHERE key='commerce_settings';
  IF auth.uid() IS NOT NULL THEN SELECT * INTO p FROM profiles WHERE id=auth.uid(); END IF;
  FOR x IN SELECT value FROM jsonb_array_elements(_items) LOOP
    _quantity:=(x->>'quantity')::integer;
    IF _quantity NOT BETWEEN 1 AND 99 OR (x->>'product_id')::uuid=ANY(_seen) THEN RAISE EXCEPTION 'Invalid cart item'; END IF;
    _seen:=array_append(_seen,(x->>'product_id')::uuid);
    SELECT * INTO sp FROM store_products WHERE id=(x->>'product_id')::uuid AND status='published';
    IF sp.id IS NULL THEN RAISE EXCEPTION 'Product unavailable'; END IF;
    SELECT * INTO mp FROM products WHERE store_product_id=sp.id;
    SELECT name INTO b FROM brands WHERE id=sp.brand_id;
    SELECT title INTO tr FROM product_translations WHERE product_id=sp.id AND locale=_locale AND approved;
    _base:=COALESCE(sp.previous_price,sp.price); _gross:=sp.price;
    IF p.id IS NOT NULL AND p.account_type='company' AND p.corporate_approved AND p.account_status='active' AND mp.corporate_price IS NOT NULL AND mp.corporate_price>0 THEN
      _gross:=round(mp.corporate_price*CASE WHEN _inclusive THEN 1 ELSE 1+_rate/100 END,2); _base:=_gross;
    END IF;
    _line:=round(_gross*_quantity,2); _net:=round(_line*100/(100+_rate),2); _vat:=_line-_net;
    _subtotal:=_subtotal+_line; _subnet:=_subnet+_net; _discount:=_discount+GREATEST(0,_base-_gross)*_quantity;
    _lines:=_lines||jsonb_build_array(jsonb_build_object('product_id',sp.id,'slug',sp.slug,'sku',sp.sku,'model',sp.model,'brand',b,'title',COALESCE(tr,sp.model),'image',sp.image_url,'quantity',_quantity,'available',sp.available AND NOT sp.is_preview,'base_price',_base,'unit_price',_gross,'unit_net',round(_gross*100/(100+_rate),2),'discount',round(GREATEST(0,_base-_gross)*_quantity,2),'line_net',_net,'vat_amount',_vat,'line_total',_line));
  END LOOP;
  _delivery:=calculate_delivery_fee(_items,_delivery_method,_city,_region,_subtotal);
  IF _delivery IS NOT NULL THEN _delivery_net:=round(_delivery*100/(100+_rate),2); _delivery_vat:=_delivery-_delivery_net; END IF;
  RETURN jsonb_build_object('items',_lines,'currency','GEL','vat_rate',_rate,'prices_include_vat',_inclusive,'subtotal',round(_subtotal,2),'subtotal_net',round(_subnet,2),'discount_total',round(_discount,2),'delivery_method',_delivery_method,'delivery_fee',_delivery,'delivery_net',_delivery_net,'net_total',round(_subnet+COALESCE(_delivery_net,0),2),'vat_total',round(_subtotal-_subnet+_delivery_vat,2),'grand_total',round(_subtotal+COALESCE(_delivery,0),2),'corporate_pricing',p.id IS NOT NULL AND p.account_type='company' AND p.corporate_approved);
END $$;

CREATE OR REPLACE FUNCTION public.create_order(_payload jsonb) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE p profiles; _existing orders; _quote jsonb; _line jsonb; _input jsonb; _items jsonb; _order orders; _number text; _cost numeric; _cost_total numeric:=0; _cost_known boolean:=true; _rates jsonb; _gross numeric; _net numeric; _qty integer; _expected numeric; _delivery_expected numeric; _customer jsonb; _delivery jsonb; _method text; _city text; _region text; _locale text; _key uuid;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Authentication required' USING ERRCODE='42501'; END IF;
  _key:=NULLIF(_payload->>'idempotency_key','')::uuid;
  IF _key IS NULL THEN RAISE EXCEPTION 'Invalid idempotency key'; END IF;
  SELECT * INTO _existing FROM orders WHERE user_id=auth.uid() AND idempotency_key=_key;
  IF _existing.id IS NOT NULL THEN RETURN jsonb_build_object('id',_existing.id,'order_number',_existing.order_number,'status',_existing.status,'duplicate',true); END IF;
  SELECT * INTO p FROM profiles WHERE id=auth.uid();
  IF p.id IS NULL OR p.account_status<>'active' THEN RAISE EXCEPTION 'Account is not active'; END IF;
  _items:=_payload->'items'; _locale:=COALESCE(_payload->>'locale','ka'); _method:=COALESCE(_payload->>'delivery_method','pickup'); _city:=COALESCE(_payload->>'city',''); _region:=COALESCE(_payload->>'region','');
  IF jsonb_typeof(_items)<>'array' OR jsonb_array_length(_items)=0 OR jsonb_array_length(_items)>100 THEN RAISE EXCEPTION 'Invalid cart'; END IF;
  PERFORM sp.id FROM store_products sp WHERE sp.id IN(SELECT (value->>'product_id')::uuid FROM jsonb_array_elements(_items)) ORDER BY sp.id FOR UPDATE;
  _quote:=quote_cart(_items,_locale,_method,_city,_region);
  FOR _input IN SELECT value FROM jsonb_array_elements(_items) LOOP
    _qty:=(_input->>'quantity')::integer; _expected:=NULLIF(_input->>'unit_price','')::numeric;
    SELECT value INTO _line FROM jsonb_array_elements(_quote->'items') WHERE value->>'product_id'=_input->>'product_id';
    IF _line IS NULL OR (_line->>'quantity')::integer<>_qty THEN RAISE EXCEPTION 'Cart changed'; END IF;
    IF _expected IS DISTINCT FROM (_line->>'unit_price')::numeric THEN RAISE EXCEPTION 'PRICE_CHANGED' USING ERRCODE='40001'; END IF;
    IF NOT COALESCE((_line->>'available')::boolean,false) THEN RAISE EXCEPTION 'PRODUCT_UNAVAILABLE' USING ERRCODE='40001'; END IF;
  END LOOP;
  _delivery_expected:=NULLIF(_payload->>'delivery_fee','')::numeric;
  IF _delivery_expected IS DISTINCT FROM (_quote->>'delivery_fee')::numeric THEN RAISE EXCEPTION 'DELIVERY_CHANGED' USING ERRCODE='40001'; END IF;
  IF COALESCE((_payload->>'terms_accepted')::boolean,false) IS NOT TRUE THEN RAISE EXCEPTION 'Terms must be accepted'; END IF;
  IF length(trim(COALESCE(_payload->>'contact_person','')))<2 OR length(trim(COALESCE(_payload->>'phone','')))<5 OR length(trim(COALESCE(_payload->>'email','')))<3 OR position('@' IN COALESCE(_payload->>'email',''))=0 THEN RAISE EXCEPTION 'Contact details are invalid'; END IF;
  IF _method='delivery' AND length(trim(COALESCE(_payload->>'address','')))<3 THEN RAISE EXCEPTION 'Delivery address is required'; END IF;
  IF p.account_type='company' AND (length(trim(COALESCE(_payload->>'company_name','')))<2 OR length(trim(COALESCE(_payload->>'company_id','')))<2) THEN RAISE EXCEPTION 'Company details are required'; END IF;
  _customer:=jsonb_build_object('first_name',p.first_name,'last_name',p.last_name,'contact_person',trim(_payload->>'contact_person'),'phone',trim(_payload->>'phone'),'email',lower(trim(_payload->>'email')),'company_name',trim(COALESCE(_payload->>'company_name','')),'company_id',trim(COALESCE(_payload->>'company_id','')));
  _delivery:=jsonb_build_object('method',_method,'city',trim(_city),'region',trim(_region),'address',trim(COALESCE(_payload->>'address','')));
  _number:='CET-'||to_char(now(),'YYYY')||'-'||lpad(nextval('order_number_seq')::text,7,'0');
  INSERT INTO orders(order_number,user_id,idempotency_key,locale,customer_type,customer_snapshot,delivery_snapshot,delivery_method,delivery_fee,delivery_net,delivery_fee_confirmed,prices_include_vat,vat_rate,subtotal,subtotal_net,discount_total,net_total,vat_total,grand_total,customer_comment)
  VALUES(_number,auth.uid(),_key,_locale,p.account_type,_customer,_delivery,_method,(_quote->>'delivery_fee')::numeric,(_quote->>'delivery_net')::numeric,_method='pickup' OR (_quote->>'delivery_fee') IS NOT NULL,(_quote->>'prices_include_vat')::boolean,(_quote->>'vat_rate')::numeric,(_quote->>'subtotal')::numeric,(_quote->>'subtotal_net')::numeric,(_quote->>'discount_total')::numeric,(_quote->>'net_total')::numeric,(_quote->>'vat_total')::numeric,(_quote->>'grand_total')::numeric,left(COALESCE(_payload->>'comment',''),2000)) RETURNING * INTO _order;
  SELECT COALESCE(value,'{}'::jsonb)||'{"GEL":1}'::jsonb INTO _rates FROM website_settings WHERE key='exchange_rates';
  FOR _line IN SELECT value FROM jsonb_array_elements(_quote->'items') LOOP
    _qty:=(_line->>'quantity')::integer; _gross:=(_line->>'unit_price')::numeric; _net:=(_line->>'unit_net')::numeric;
    SELECT round((COALESCE(sp.promo_price,sp.purchase_price)*(_rates->>sp.currency)::numeric)+COALESCE(mp.additional_costs,0),2) INTO _cost
      FROM products mp JOIN supplier_products sp ON sp.master_product_id=mp.id AND sp.missing_since IS NULL AND COALESCE(sp.promo_price,sp.purchase_price) IS NOT NULL
      WHERE mp.store_product_id=(_line->>'product_id')::uuid ORDER BY (sp.supplier_id=mp.preferred_supplier_id) DESC NULLS LAST,(COALESCE(sp.promo_price,sp.purchase_price)*(_rates->>sp.currency)::numeric),sp.id LIMIT 1;
    IF _cost IS NULL THEN _cost_known:=false; ELSE _cost_total:=_cost_total+_cost*_qty; END IF;
    INSERT INTO order_items(order_id,product_id,product_name,model,sku,image_url,quantity,base_price,selling_price,net_selling_price,discount_amount,vat_rate,vat_amount,line_total,purchase_cost,expected_gross_profit)
    VALUES(_order.id,(_line->>'product_id')::uuid,_line->>'title',_line->>'model',_line->>'sku',_line->>'image',_qty,(_line->>'base_price')::numeric,_gross,_net,(_line->>'discount')::numeric,(_quote->>'vat_rate')::numeric,(_line->>'vat_amount')::numeric,(_line->>'line_total')::numeric,_cost,CASE WHEN _cost IS NULL THEN NULL ELSE round((_net-_cost)*_qty,2) END);
  END LOOP;
  UPDATE orders SET internal_purchase_cost=CASE WHEN _cost_known THEN round(_cost_total,2) ELSE NULL END,expected_gross_profit=CASE WHEN _cost_known THEN round((_quote->>'subtotal_net')::numeric-_cost_total,2) ELSE NULL END WHERE id=_order.id RETURNING * INTO _order;
  INSERT INTO order_events(order_id,actor,event_type,to_status,comment,metadata) VALUES(_order.id,auth.uid(),'submitted','new','',jsonb_build_object('delivery_fee_confirmed',_order.delivery_fee_confirmed));
  INSERT INTO activity_logs(actor,action,entity,entity_id,details) VALUES(auth.uid(),'order_submitted','order',_order.id,jsonb_build_object('order_number',_order.order_number,'total',_order.grand_total));
  DELETE FROM cart_items WHERE user_id=auth.uid();
  RETURN jsonb_build_object('id',_order.id,'order_number',_order.order_number,'status',_order.status,'duplicate',false);
END $$;

CREATE OR REPLACE FUNCTION public.my_orders() RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public,pg_temp AS $$
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Authentication required' USING ERRCODE='42501'; END IF;
  RETURN COALESCE((SELECT jsonb_agg(jsonb_build_object('id',o.id,'order_number',o.order_number,'status',o.status,'payment_status',o.payment_status,'grand_total',o.grand_total,'vat_total',o.vat_total,'delivery_fee',o.delivery_fee,'delivery_fee_confirmed',o.delivery_fee_confirmed,'created_at',o.created_at,'item_count',(SELECT COALESCE(sum(quantity),0) FROM order_items WHERE order_id=o.id)) ORDER BY o.created_at DESC) FROM orders o WHERE o.user_id=auth.uid()),'[]'::jsonb);
END $$;

CREATE OR REPLACE FUNCTION public.my_order(_order uuid) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE o orders;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Authentication required' USING ERRCODE='42501'; END IF;
  SELECT * INTO o FROM orders WHERE id=_order AND user_id=auth.uid();
  IF o.id IS NULL THEN RAISE EXCEPTION 'Order not found'; END IF;
  RETURN jsonb_build_object('order',jsonb_build_object('id',o.id,'order_number',o.order_number,'status',o.status,'payment_status',o.payment_status,'locale',o.locale,'customer_type',o.customer_type,'customer',o.customer_snapshot,'delivery',o.delivery_snapshot,'delivery_method',o.delivery_method,'delivery_fee',o.delivery_fee,'delivery_fee_confirmed',o.delivery_fee_confirmed,'subtotal',o.subtotal,'subtotal_net',o.subtotal_net,'discount_total',o.discount_total,'net_total',o.net_total,'vat_rate',o.vat_rate,'vat_total',o.vat_total,'grand_total',o.grand_total,'comment',o.customer_comment,'created_at',o.created_at,'updated_at',o.updated_at),'items',(SELECT COALESCE(jsonb_agg(jsonb_build_object('id',i.id,'product_id',i.product_id,'product_name',i.product_name,'model',i.model,'sku',i.sku,'image_url',i.image_url,'quantity',i.quantity,'base_price',i.base_price,'selling_price',i.selling_price,'net_selling_price',i.net_selling_price,'discount_amount',i.discount_amount,'vat_rate',i.vat_rate,'vat_amount',i.vat_amount,'line_total',i.line_total) ORDER BY i.id),'[]'::jsonb) FROM order_items i WHERE i.order_id=o.id),'events',(SELECT COALESCE(jsonb_agg(jsonb_build_object('id',e.id,'event_type',e.event_type,'from_status',e.from_status,'to_status',e.to_status,'comment',e.comment,'created_at',e.created_at) ORDER BY e.created_at),'[]'::jsonb) FROM order_events e WHERE e.order_id=o.id AND e.visible_to_customer));
END $$;

REVOKE ALL ON FUNCTION public.merge_guest_cart(jsonb),public.calculate_delivery_fee(jsonb,text,text,text,numeric),public.quote_cart(jsonb,text,text,text,text),public.create_order(jsonb),public.my_orders(),public.my_order(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.merge_guest_cart(jsonb),public.create_order(jsonb),public.my_orders(),public.my_order(uuid) TO authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.calculate_delivery_fee(jsonb,text,text,text,numeric),public.quote_cart(jsonb,text,text,text,text) TO anon,authenticated,service_role;
