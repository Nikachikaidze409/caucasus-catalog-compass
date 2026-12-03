ALTER TABLE public.pricing_rules ADD COLUMN include_subcategories boolean NOT NULL DEFAULT true;
ALTER TABLE public.pricing_proposals
  ADD COLUMN product_updated_at timestamptz,
  ADD COLUMN rule_updated_at timestamptz,
  ADD COLUMN supplier_product_id uuid REFERENCES public.supplier_products(id) ON DELETE SET NULL,
  ADD COLUMN supplier_product_updated_at timestamptz,
  ADD COLUMN cost_snapshot jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN rule_snapshot jsonb NOT NULL DEFAULT '{}'::jsonb;

CREATE OR REPLACE FUNCTION public.save_pricing_rule(_rule_id uuid, _expected_updated_at timestamptz, _name text, _scope text, _scope_value text, _min_cost numeric, _max_cost numeric, _method text, _value numeric, _rounding text, _priority integer, _active boolean, _include_subcategories boolean) RETURNS jsonb LANGUAGE plpgsql SET search_path = public AS $$
DECLARE _id uuid; _version timestamptz;
BEGIN
  PERFORM require_admin();
  IF length(trim(_name)) < 2 OR _scope NOT IN ('all','supplier','brand','category','product') OR _method NOT IN ('fixed_profit','markup','target_margin') OR _rounding NOT IN ('none','whole','nine') THEN RAISE EXCEPTION 'Check the highlighted values and try again.'; END IF;
  IF _scope <> 'all' AND trim(_scope_value) = '' THEN RAISE EXCEPTION 'Choose what the rule applies to'; END IF;
  IF _value < 0 OR (_method = 'target_margin' AND _value >= 100) THEN RAISE EXCEPTION 'Target margin must be below 100%%'; END IF;
  IF (_min_cost IS NOT NULL AND _min_cost < 0) OR (_max_cost IS NOT NULL AND _max_cost < 0) OR (_min_cost IS NOT NULL AND _max_cost IS NOT NULL AND _max_cost < _min_cost) THEN RAISE EXCEPTION 'The cost range is invalid'; END IF;
  IF _scope = 'supplier' AND NOT EXISTS (SELECT 1 FROM suppliers WHERE id = _scope_value::uuid) THEN RAISE EXCEPTION 'Choose a valid supplier'; END IF;
  IF _scope = 'category' AND NOT EXISTS (SELECT 1 FROM categories WHERE id = _scope_value::uuid) THEN RAISE EXCEPTION 'Choose a valid category'; END IF;
  IF _scope = 'product' AND NOT EXISTS (SELECT 1 FROM products WHERE id = _scope_value::uuid) THEN RAISE EXCEPTION 'Choose a valid product'; END IF;
  IF _rule_id IS NULL THEN
    INSERT INTO pricing_rules(name,scope,scope_value,min_cost,max_cost,method,value,rounding,priority,active,include_subcategories,created_by)
    VALUES(trim(_name),_scope,CASE WHEN _scope='all' THEN '' ELSE trim(_scope_value) END,_min_cost,_max_cost,_method,_value,_rounding,_priority,_active,_include_subcategories,auth.uid()) RETURNING id,updated_at INTO _id,_version;
  ELSE
    PERFORM 1 FROM pricing_rules WHERE id=_rule_id FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'Pricing rule not found'; END IF;
    IF EXISTS(SELECT 1 FROM pricing_rules WHERE id=_rule_id AND updated_at IS DISTINCT FROM _expected_updated_at) THEN RAISE EXCEPTION 'This pricing rule was changed by another administrator. Reload it before saving.' USING ERRCODE='40001'; END IF;
    UPDATE pricing_rules SET name=trim(_name),scope=_scope,scope_value=CASE WHEN _scope='all' THEN '' ELSE trim(_scope_value) END,min_cost=_min_cost,max_cost=_max_cost,method=_method,value=_value,rounding=_rounding,priority=_priority,active=_active,include_subcategories=_include_subcategories,updated_at=now() WHERE id=_rule_id RETURNING id,updated_at INTO _id,_version;
  END IF;
  INSERT INTO activity_logs(actor,action,entity,entity_id,details) VALUES(auth.uid(),'pricing_rule_saved','pricing_rule',_id,jsonb_build_object('name',trim(_name),'priority',_priority));
  RETURN jsonb_build_object('id',_id,'updated_at',_version);
END $$;

CREATE OR REPLACE FUNCTION public.calculate_pricing_proposals() RETURNS jsonb LANGUAGE plpgsql SET search_path = public AS $$
DECLARE _rates jsonb; _count integer;
BEGIN
  PERFORM require_admin();
  PERFORM pg_advisory_xact_lock(hashtext('cet-pricing-proposals'));
  SELECT COALESCE(value, '{}'::jsonb) INTO _rates FROM website_settings WHERE key = 'exchange_rates';
  _rates := COALESCE(_rates, '{}'::jsonb) || '{"GEL":1}'::jsonb;
  DELETE FROM pricing_proposals WHERE status = 'pending';
  WITH offers AS (
    SELECT sp.id AS offer_id,sp.updated_at AS offer_updated_at,sp.master_product_id AS product_id,sp.supplier_id,sp.brand,sp.purchase_price,sp.promo_price,sp.currency,
      COALESCE(sp.promo_price,sp.purchase_price) * NULLIF((_rates->>sp.currency)::numeric,0) AS cost_gel
    FROM supplier_products sp WHERE sp.master_product_id IS NOT NULL AND sp.missing_since IS NULL AND COALESCE(sp.promo_price,sp.purchase_price) IS NOT NULL
  ), chosen AS (
    SELECT DISTINCT ON (p.id) p.id,p.brand,p.category_id,p.retail_price,p.additional_costs,p.updated_at AS product_updated_at,o.supplier_id,o.offer_id,o.offer_updated_at,o.purchase_price,o.promo_price,o.currency,round(o.cost_gel+p.additional_costs,2) AS total_cost
    FROM products p JOIN offers o ON o.product_id=p.id WHERE o.cost_gel IS NOT NULL AND p.status <> 'archived'
    ORDER BY p.id,(o.supplier_id=p.preferred_supplier_id) DESC NULLS LAST,o.cost_gel,o.offer_id
  ), matched AS (
    SELECT c.*,m.rule_id,m.rule_updated_at,m.proposed,m.rule_snapshot,m.category_depth FROM chosen c CROSS JOIN LATERAL (
      WITH RECURSIVE lineage AS (
        SELECT cat.id,cat.parent_id,0 AS depth FROM categories cat WHERE cat.id=c.category_id
        UNION ALL SELECT parent.id,parent.parent_id,lineage.depth+1 FROM categories parent JOIN lineage ON parent.id=lineage.parent_id
      )
      SELECT r.id AS rule_id,r.updated_at AS rule_updated_at,rule_price(c.total_cost,r.method,r.value,r.rounding) AS proposed,
        jsonb_build_object('name',r.name,'scope',r.scope,'scope_value',r.scope_value,'method',r.method,'value',r.value,'rounding',r.rounding,'priority',r.priority,'include_subcategories',r.include_subcategories) AS rule_snapshot,
        (SELECT min(depth) FROM lineage WHERE lineage.id::text=r.scope_value) AS category_depth
      FROM pricing_rules r WHERE r.active
        AND (r.scope='all' OR (r.scope='product' AND r.scope_value=c.id::text) OR (r.scope='supplier' AND r.scope_value=c.supplier_id::text)
          OR (r.scope='brand' AND lower(r.scope_value)=lower(c.brand)) OR (r.scope='category' AND EXISTS(SELECT 1 FROM lineage l WHERE l.id::text=r.scope_value AND (r.include_subcategories OR l.depth=0))))
        AND (r.min_cost IS NULL OR c.total_cost>=r.min_cost) AND (r.max_cost IS NULL OR c.total_cost<=r.max_cost)
      ORDER BY r.priority DESC,CASE r.scope WHEN 'product' THEN 5 WHEN 'supplier' THEN 4 WHEN 'category' THEN 3 WHEN 'brand' THEN 2 ELSE 1 END DESC,
        (SELECT min(depth) FROM lineage WHERE lineage.id::text=r.scope_value) ASC NULLS LAST,
        (COALESCE(r.max_cost,c.total_cost)-COALESCE(r.min_cost,0)) ASC,r.created_at ASC,r.id ASC LIMIT 1
    ) m
  )
  INSERT INTO pricing_proposals(product_id,rule_id,total_cost,current_price,proposed_price,manual_override,product_updated_at,rule_updated_at,supplier_product_id,supplier_product_updated_at,cost_snapshot,rule_snapshot)
  SELECT m.id,m.rule_id,m.total_cost,m.retail_price,m.proposed,
    EXISTS(SELECT 1 FROM field_ownership f WHERE f.product_id=m.id AND f.field='retail_price' AND f.locked),
    m.product_updated_at,m.rule_updated_at,m.offer_id,m.offer_updated_at,
    jsonb_build_object('supplier_product_id',m.offer_id,'purchase_price',m.purchase_price,'promo_price',m.promo_price,'currency',m.currency,'additional_costs',m.additional_costs,'rates',_rates),m.rule_snapshot
  FROM matched m WHERE m.proposed>0 AND m.proposed IS DISTINCT FROM m.retail_price;
  GET DIAGNOSTICS _count=ROW_COUNT;
  RETURN jsonb_build_object('proposals',_count);
END $$;

CREATE OR REPLACE FUNCTION public.decide_pricing_proposals(_ids uuid[],_approve boolean) RETURNS jsonb LANGUAGE plpgsql SET search_path=public AS $$
DECLARE _count integer; _skipped integer:=0; _rates jsonb;
BEGIN
  PERFORM require_admin();
  PERFORM pg_advisory_xact_lock(hashtext('cet-pricing-proposals'));
  SELECT COALESCE(value,'{}'::jsonb)||'{"GEL":1}'::jsonb INTO _rates FROM website_settings WHERE key='exchange_rates';
  PERFORM 1 FROM products p JOIN pricing_proposals pp ON pp.product_id=p.id WHERE pp.id=ANY(_ids) AND pp.status='pending' FOR UPDATE OF p,pp;
  IF _approve AND EXISTS(
    SELECT 1 FROM pricing_proposals pp JOIN products p ON p.id=pp.product_id
    WHERE pp.id=ANY(_ids) AND pp.status='pending' AND NOT pp.manual_override AND (
      pp.product_updated_at IS NULL OR pp.rule_updated_at IS NULL OR pp.supplier_product_updated_at IS NULL OR
      p.updated_at IS DISTINCT FROM pp.product_updated_at OR p.retail_price IS DISTINCT FROM pp.current_price OR
      NOT EXISTS(SELECT 1 FROM pricing_rules r WHERE r.id=pp.rule_id AND r.updated_at=pp.rule_updated_at) OR
      NOT EXISTS(SELECT 1 FROM supplier_products sp WHERE sp.id=pp.supplier_product_id AND sp.updated_at=pp.supplier_product_updated_at) OR
      pp.cost_snapshot->'rates' IS DISTINCT FROM _rates)
  ) THEN RAISE EXCEPTION 'Product, supplier cost, exchange rate or pricing rule changed after calculation. Calculate proposals again.' USING ERRCODE='40001'; END IF;
  IF _approve THEN
    SELECT count(*) INTO _skipped FROM pricing_proposals WHERE id=ANY(_ids) AND status='pending' AND manual_override;
    UPDATE products p SET retail_price=pp.proposed_price,promo_price=CASE WHEN p.promo_price>=pp.proposed_price THEN NULL ELSE p.promo_price END,updated_at=now()
    FROM pricing_proposals pp WHERE pp.id=ANY(_ids) AND pp.status='pending' AND NOT pp.manual_override AND pp.product_id=p.id;
  END IF;
  UPDATE pricing_proposals SET status=CASE WHEN _approve THEN 'approved' ELSE 'rejected' END,decided_by=auth.uid(),decided_at=now()
  WHERE id=ANY(_ids) AND status='pending' AND (NOT _approve OR NOT manual_override);
  GET DIAGNOSTICS _count=ROW_COUNT;
  INSERT INTO activity_logs(actor,action,entity,details) VALUES(auth.uid(),CASE WHEN _approve THEN 'pricing_approved' ELSE 'pricing_rejected' END,'pricing',jsonb_build_object('total',_count,'manual_overrides_preserved',_skipped));
  RETURN jsonb_build_object('total',_count,'manual_overrides_preserved',_skipped);
END $$;

CREATE OR REPLACE FUNCTION public.pricing_profitability_summary() RETURNS jsonb LANGUAGE plpgsql STABLE SET search_path=public AS $$
BEGIN
  PERFORM require_admin();
  RETURN (SELECT jsonb_build_object('proposals',count(*),'current_value',COALESCE(sum(current_price),0),'proposed_value',COALESCE(sum(proposed_price),0),'current_gross_profit',COALESCE(sum(current_price-total_cost),0),'projected_gross_profit',COALESCE(sum(proposed_price-total_cost),0),'projected_margin',CASE WHEN sum(proposed_price)>0 THEN round((sum(proposed_price)-sum(total_cost))/sum(proposed_price)*100,2) ELSE 0 END,'manual_overrides',count(*) FILTER(WHERE manual_override),'increases',count(*) FILTER(WHERE current_price IS NOT NULL AND proposed_price>current_price),'decreases',count(*) FILTER(WHERE current_price IS NOT NULL AND proposed_price<current_price)) FROM pricing_proposals WHERE status='pending');
END $$;

REVOKE ALL ON FUNCTION public.save_pricing_rule(uuid,timestamptz,text,text,text,numeric,numeric,text,numeric,text,integer,boolean,boolean),public.pricing_profitability_summary() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.save_pricing_rule(uuid,timestamptz,text,text,text,numeric,numeric,text,numeric,text,integer,boolean,boolean),public.pricing_profitability_summary() TO authenticated,service_role;