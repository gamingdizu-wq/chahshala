-- ============================================================================
-- AetherBite Phase 9 — Multi-Building, Branch Config & Manager Scoping
-- ============================================================================

ALTER TABLE public.buildings
  ADD COLUMN IF NOT EXISTS kitchen_name TEXT NOT NULL DEFAULT 'Central Kitchen',
  ADD COLUMN IF NOT EXISTS kitchen_capacity_per_slot INTEGER NOT NULL DEFAULT 40 CHECK (kitchen_capacity_per_slot > 0),
  ADD COLUMN IF NOT EXISTS open_hours_label TEXT NOT NULL DEFAULT '07:30 AM - 10:30 PM',
  ADD COLUMN IF NOT EXISTS price_adjustment_percent NUMERIC(5, 2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS active_promotion TEXT NOT NULL DEFAULT '';

CREATE TABLE IF NOT EXISTS public.building_product_overrides (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  building_id TEXT NOT NULL REFERENCES public.buildings(id) ON DELETE CASCADE,
  product_id TEXT NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  custom_price NUMERIC(10, 2) CHECK (custom_price IS NULL OR custom_price >= 0),
  is_available BOOLEAN NOT NULL DEFAULT TRUE,
  stock_override INTEGER CHECK (stock_override IS NULL OR stock_override >= 0),
  UNIQUE (building_id, product_id)
);

ALTER TABLE public.building_product_overrides ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.is_manager_for_building(p_building_id TEXT)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.is_admin_or_owner() OR EXISTS (
    SELECT 1
    FROM public.user_roles ur
    WHERE ur.user_id = auth.uid()
      AND ur.role IN ('branch_manager', 'kitchen_manager', 'delivery_manager')
      AND (ur.assigned_building_id IS NULL OR ur.assigned_building_id = p_building_id)
  );
$$;

CREATE POLICY "Public read building overrides" ON public.building_product_overrides
  FOR SELECT USING (TRUE);

CREATE POLICY "Scoped managers update building overrides" ON public.building_product_overrides
  FOR ALL USING (public.is_manager_for_building(building_id))
  WITH CHECK (public.is_manager_for_building(building_id));
