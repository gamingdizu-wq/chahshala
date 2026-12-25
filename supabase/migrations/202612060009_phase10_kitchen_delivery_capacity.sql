-- ============================================================================
-- AetherBite Phase 10 — Kitchen, Delivery, Capacity Slots & Live Tracking
-- ============================================================================

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS is_priority BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS is_delayed BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS delay_reason TEXT,
  ADD COLUMN IF NOT EXISTS delivery_slot_id TEXT;

CREATE TABLE IF NOT EXISTS public.delivery_slots (
  id TEXT PRIMARY KEY,
  label TEXT NOT NULL,
  start_hour INTEGER NOT NULL CHECK (start_hour BETWEEN 0 AND 23),
  end_hour INTEGER NOT NULL CHECK (end_hour BETWEEN 0 AND 23),
  max_capacity INTEGER NOT NULL DEFAULT 30 CHECK (max_capacity > 0),
  booked_count INTEGER NOT NULL DEFAULT 0 CHECK (booked_count >= 0),
  is_admin_override_open BOOLEAN NOT NULL DEFAULT FALSE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS public.delivery_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id TEXT NOT NULL UNIQUE REFERENCES public.orders(id) ON DELETE CASCADE,
  staff_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  staff_name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'assigned' CHECK (
    status IN ('assigned', 'picked_up', 'out_for_delivery', 'delivered')
  ),
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  picked_up_at TIMESTAMPTZ,
  delivered_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.delivery_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id TEXT NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.delivery_slots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.delivery_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.delivery_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public read delivery slots" ON public.delivery_slots
  FOR SELECT USING (is_active = TRUE OR public.is_staff_or_manager());

CREATE POLICY "Admins manage delivery slots" ON public.delivery_slots
  FOR ALL USING (public.is_admin_or_owner()) WITH CHECK (public.is_admin_or_owner());

CREATE POLICY "Delivery staff read assigned deliveries" ON public.delivery_assignments
  FOR SELECT USING (staff_user_id = auth.uid() OR public.is_staff_or_manager());

CREATE POLICY "Delivery staff update own assignments" ON public.delivery_assignments
  FOR UPDATE USING (staff_user_id = auth.uid() OR public.is_staff_or_manager())
  WITH CHECK (staff_user_id = auth.uid() OR public.is_staff_or_manager());

CREATE POLICY "Read delivery events for own or staff orders" ON public.delivery_events
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = delivery_events.order_id
        AND (o.user_id = auth.uid() OR public.is_staff_or_manager())
    )
  );
