CREATE TABLE public.pricing_rules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  scope text NOT NULL DEFAULT 'all' CHECK (scope IN ('all','supplier','brand','category','product')),
  scope_value text NOT NULL DEFAULT '',
  min_cost numeric(12,2),
  max_cost numeric(12,2),
  method text NOT NULL CHECK (method IN ('fixed_profit','markup','target_margin')),
  value numeric(12,4) NOT NULL CHECK (value >= 0),
  rounding text NOT NULL DEFAULT 'whole' CHECK (rounding IN ('none','whole','nine')),
  priority integer NOT NULL DEFAULT 0,
  active boolean NOT NULL DEFAULT true,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (method <> 'target_margin' OR value < 100)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.pricing_rules TO authenticated;
GRANT ALL ON public.pricing_rules TO service_role;
ALTER TABLE public.pricing_rules ENABLE ROW LEVEL SECURITY;
CREATE POLICY admin_all ON public.pricing_rules FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE TABLE public.pricing_proposals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  rule_id uuid REFERENCES public.pricing_rules(id) ON DELETE SET NULL,
  total_cost numeric(12,2) NOT NULL,
  current_price numeric(12,2),
  proposed_price numeric(12,2) NOT NULL,
  manual_override boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
  decided_by uuid,
  decided_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX pricing_proposals_status_idx ON public.pricing_proposals(status, created_at);
CREATE UNIQUE INDEX pricing_proposals_one_pending ON public.pricing_proposals(product_id) WHERE status = 'pending';
GRANT SELECT, INSERT, UPDATE, DELETE ON public.pricing_proposals TO authenticated;
GRANT ALL ON public.pricing_proposals TO service_role;
ALTER TABLE public.pricing_proposals ENABLE ROW LEVEL SECURITY;
CREATE POLICY admin_all ON public.pricing_proposals FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Price from a rule: fixed profit = cost + value; markup = cost × (1 + value%); target margin = cost ÷ (1 − value%).
CREATE OR REPLACE FUNCTION public.rule_price(_cost numeric, _method text, _value numeric, _rounding text) RETURNS numeric LANGUAGE sql IMMUTABLE AS $$
  WITH raw AS (SELECT CASE _method WHEN 'fixed_profit' THEN _cost + _value WHEN 'markup' THEN _cost * (1 + _value / 100) ELSE _cost / (1 - _value / 100) END AS p)
  SELECT CASE _rounding WHEN 'none' THEN round(p, 2) WHEN 'whole' THEN ceil(p) ELSE ceil((p + 1) / 10) * 10 - 1 END FROM raw
$$;

CREATE OR REPLACE FUNCTION public.calculate_pricing_proposals() RETURNS jsonb LANGUAGE plpgsql SET search_path = public AS $$
DECLARE _rates jsonb; _count integer;
BEGIN
  PERFORM require_admin();
  SELECT COALESCE(value, '{}'::jsonb) INTO _rates FROM website_settings WHERE key = 'exchange_rates';
  _rates := COALESCE(_rates, '{}'::jsonb) || '{"GEL":1}'::jsonb;
  DELETE FROM pricing_proposals WHERE status = 'pending';
  WITH offers AS (
    SELECT sp.master_product_id AS product_id, sp.supplier_id, sp.brand,
      COALESCE(sp.promo_price, sp.purchase_price) * NULLIF((_rates->>sp.currency)::numeric, 0) AS cost_gel
    FROM supplier_products sp
    WHERE sp.master_product_id IS NOT NULL AND sp.missing_since IS NULL AND COALESCE(sp.promo_price, sp.purchase_price) IS NOT NULL
  ), chosen AS (
    SELECT DISTINCT ON (p.id) p.id, p.brand, p.category_id, p.retail_price, o.supplier_id, round(o.cost_gel + p.additional_costs, 2) AS total_cost
    FROM products p JOIN offers o ON o.product_id = p.id
    WHERE o.cost_gel IS NOT NULL AND p.status <> 'archived'
    ORDER BY p.id, (o.supplier_id = p.preferred_supplier_id) DESC NULLS LAST, o.cost_gel
  ), matched AS (
    SELECT c.*, r.id AS rule_id, rule_price(c.total_cost, r.method, r.value, r.rounding) AS proposed
    FROM chosen c CROSS JOIN LATERAL (
      SELECT * FROM pricing_rules r WHERE r.active
        AND (r.scope = 'all' OR (r.scope = 'product' AND r.scope_value = c.id::text) OR (r.scope = 'supplier' AND r.scope_value = c.supplier_id::text)
             OR (r.scope = 'brand' AND lower(r.scope_value) = lower(c.brand)) OR (r.scope = 'category' AND r.scope_value = c.category_id::text))
        AND (r.min_cost IS NULL OR c.total_cost >= r.min_cost) AND (r.max_cost IS NULL OR c.total_cost <= r.max_cost)
      ORDER BY r.priority DESC, CASE r.scope WHEN 'product' THEN 5 WHEN 'supplier' THEN 4 WHEN 'category' THEN 3 WHEN 'brand' THEN 2 ELSE 1 END DESC, r.created_at
      LIMIT 1) r
  )
  INSERT INTO pricing_proposals(product_id, rule_id, total_cost, current_price, proposed_price, manual_override)
  SELECT m.id, m.rule_id, m.total_cost, m.retail_price, m.proposed,
    EXISTS (SELECT 1 FROM field_ownership f WHERE f.product_id = m.id AND f.field = 'retail_price' AND f.locked)
  FROM matched m WHERE m.proposed > 0 AND m.proposed IS DISTINCT FROM m.retail_price;
  GET DIAGNOSTICS _count = ROW_COUNT;
  RETURN jsonb_build_object('proposals', _count);
END $$;

CREATE OR REPLACE FUNCTION public.decide_pricing_proposals(_ids uuid[], _approve boolean) RETURNS jsonb LANGUAGE plpgsql SET search_path = public AS $$
DECLARE _count integer;
BEGIN
  PERFORM require_admin();
  IF _approve THEN
    UPDATE products p SET retail_price = pp.proposed_price,
      promo_price = CASE WHEN p.promo_price IS NOT NULL AND p.promo_price >= pp.proposed_price THEN NULL ELSE p.promo_price END,
      updated_at = now()
    FROM pricing_proposals pp WHERE pp.id = ANY(_ids) AND pp.status = 'pending' AND pp.product_id = p.id;
  END IF;
  UPDATE pricing_proposals SET status = CASE WHEN _approve THEN 'approved' ELSE 'rejected' END, decided_by = auth.uid(), decided_at = now()
  WHERE id = ANY(_ids) AND status = 'pending';
  GET DIAGNOSTICS _count = ROW_COUNT;
  INSERT INTO activity_logs(actor, action, entity, details) VALUES (auth.uid(), CASE WHEN _approve THEN 'pricing_approved' ELSE 'pricing_rejected' END, 'pricing', jsonb_build_object('total', _count));
  RETURN jsonb_build_object('total', _count);
END $$;