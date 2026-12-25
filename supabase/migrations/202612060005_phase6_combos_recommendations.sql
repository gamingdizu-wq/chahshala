-- ============================================================================
-- AetherBite Phase 6 — Smart Combos & Personalized Recommendations Schema
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.combos (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  combo_type TEXT NOT NULL CHECK (
    combo_type IN ('breakfast', 'lunch', 'tea_snacks', 'burger_fries', 'custom', 'corporate')
  ),
  discount_percent NUMERIC(5, 2) NOT NULL DEFAULT 12.00 CHECK (discount_percent >= 0 AND discount_percent <= 70),
  override_price NUMERIC(10, 2) CHECK (override_price IS NULL OR override_price >= 0),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  is_featured BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.combo_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  combo_id TEXT NOT NULL REFERENCES public.combos(id) ON DELETE CASCADE,
  product_id TEXT NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity > 0),
  is_addon BOOLEAN NOT NULL DEFAULT FALSE,
  UNIQUE (combo_id, product_id, is_addon)
);

CREATE INDEX IF NOT EXISTS idx_combo_items_combo ON public.combo_items(combo_id);

DROP TRIGGER IF EXISTS trg_combos_updated ON public.combos;
CREATE TRIGGER trg_combos_updated BEFORE UPDATE ON public.combos
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.combos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.combo_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public read active combos" ON public.combos
  FOR SELECT USING (is_active = TRUE OR public.is_staff_or_manager());

CREATE POLICY "Admins manage combos" ON public.combos
  FOR ALL USING (public.current_user_has_role(ARRAY['super_admin', 'business_owner', 'branch_manager']))
  WITH CHECK (public.current_user_has_role(ARRAY['super_admin', 'business_owner', 'branch_manager']));

CREATE POLICY "Public read combo items" ON public.combo_items
  FOR SELECT USING (TRUE);

CREATE POLICY "Admins manage combo items" ON public.combo_items
  FOR ALL USING (public.current_user_has_role(ARRAY['super_admin', 'business_owner', 'branch_manager']))
  WITH CHECK (public.current_user_has_role(ARRAY['super_admin', 'business_owner', 'branch_manager']));
