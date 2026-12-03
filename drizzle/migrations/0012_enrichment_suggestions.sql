CREATE TABLE public.enrichment_suggestions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('specs','description','image')),
  locale text NOT NULL DEFAULT '',
  value jsonb NOT NULL,
  sources jsonb NOT NULL DEFAULT '[]'::jsonb,
  needs_review boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
  created_by uuid,
  decided_by uuid,
  decided_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX enrichment_suggestions_product_idx ON public.enrichment_suggestions(product_id, status);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.enrichment_suggestions TO authenticated;
GRANT ALL ON public.enrichment_suggestions TO service_role;
ALTER TABLE public.enrichment_suggestions ENABLE ROW LEVEL SECURITY;
CREATE POLICY admin_all ON public.enrichment_suggestions FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));