CREATE OR REPLACE FUNCTION public.touch_supplier_product_version() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
BEGIN
  IF NEW IS DISTINCT FROM OLD THEN NEW.updated_at:=clock_timestamp(); END IF;
  RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION public.decide_pricing_proposals(_ids uuid[],_approve boolean) RETURNS jsonb LANGUAGE plpgsql SET search_path=public AS $$
DECLARE _count integer; _skipped integer:=0; _rates jsonb;
BEGIN
  PERFORM require_admin();
  PERFORM pg_advisory_xact_lock(hashtext('cet-pricing-proposals'));
  SELECT COALESCE(value,'{}'::jsonb)||'{"GEL":1}'::jsonb INTO _rates FROM website_settings WHERE key='exchange_rates';
  _rates:=COALESCE(_rates,'{"GEL":1}'::jsonb);
  PERFORM 1 FROM products p JOIN pricing_proposals pp ON pp.product_id=p.id WHERE pp.id=ANY(_ids) AND pp.status='pending' FOR UPDATE OF p,pp;
  IF _approve AND EXISTS(
    SELECT 1 FROM pricing_proposals pp JOIN products p ON p.id=pp.product_id
    WHERE pp.id=ANY(_ids) AND pp.status='pending' AND NOT pp.manual_override AND (
      pp.product_updated_at IS NULL OR pp.rule_updated_at IS NULL OR pp.supplier_product_updated_at IS NULL OR
      p.updated_at IS DISTINCT FROM pp.product_updated_at OR p.retail_price IS DISTINCT FROM pp.current_price OR
      p.additional_costs IS DISTINCT FROM (pp.cost_snapshot->>'additional_costs')::numeric OR
      NOT EXISTS(SELECT 1 FROM pricing_rules r WHERE r.id=pp.rule_id AND r.updated_at=pp.rule_updated_at) OR
      NOT EXISTS(SELECT 1 FROM supplier_products sp WHERE sp.id=pp.supplier_product_id AND sp.updated_at=pp.supplier_product_updated_at
        AND sp.purchase_price IS NOT DISTINCT FROM (pp.cost_snapshot->>'purchase_price')::numeric
        AND sp.promo_price IS NOT DISTINCT FROM (pp.cost_snapshot->>'promo_price')::numeric
        AND sp.currency IS NOT DISTINCT FROM pp.cost_snapshot->>'currency' AND sp.missing_since IS NULL) OR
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