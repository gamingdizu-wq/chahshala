-- ============================================================================
-- AetherBite Phase 7 — Scheduled Orders, Subscriptions, Group & Corporate Orders
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.meal_plans (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  cadence TEXT NOT NULL CHECK (cadence IN ('Daily', 'Weekly', 'Monthly', 'Corporate')),
  meal_slot TEXT NOT NULL CHECK (meal_slot IN ('Breakfast', 'Lunch', 'Tea & Coffee', 'All Day')),
  meals_included INTEGER NOT NULL CHECK (meals_included > 0),
  price NUMERIC(10, 2) NOT NULL CHECK (price >= 0),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.subscriptions (
  id TEXT PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  plan_id TEXT NOT NULL REFERENCES public.meal_plans(id),
  building_id TEXT NOT NULL REFERENCES public.buildings(id),
  floor_number TEXT NOT NULL,
  office_number TEXT NOT NULL,
  delivery_slot TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Active' CHECK (status IN ('Active', 'Paused', 'Cancelled')),
  remaining_meals INTEGER NOT NULL CHECK (remaining_meals >= 0),
  skipped_dates DATE[] NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Prevents duplicate subscription order generation for the same date
CREATE TABLE IF NOT EXISTS public.subscription_meals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subscription_id TEXT NOT NULL REFERENCES public.subscriptions(id) ON DELETE CASCADE,
  service_date DATE NOT NULL,
  order_id TEXT REFERENCES public.orders(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (subscription_id, service_date)
);

CREATE TABLE IF NOT EXISTS public.scheduled_orders (
  id TEXT PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  building_id TEXT NOT NULL REFERENCES public.buildings(id),
  floor_number TEXT NOT NULL,
  office_number TEXT NOT NULL,
  scheduled_date DATE NOT NULL,
  time_slot TEXT NOT NULL,
  repeat_cadence TEXT NOT NULL DEFAULT 'Once' CHECK (repeat_cadence IN ('Once', 'Daily', 'Weekly')),
  items JSONB NOT NULL DEFAULT '[]'::JSONB,
  total_amount NUMERIC(10, 2) NOT NULL CHECK (total_amount >= 0),
  reminder_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  status TEXT NOT NULL DEFAULT 'Scheduled' CHECK (status IN ('Scheduled', 'Dispatched', 'Cancelled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.group_orders (
  id TEXT PRIMARY KEY,
  invite_code TEXT UNIQUE NOT NULL,
  host_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  host_name TEXT NOT NULL,
  title TEXT NOT NULL,
  building_id TEXT NOT NULL REFERENCES public.buildings(id),
  floor_number TEXT NOT NULL,
  office_number TEXT NOT NULL,
  payment_split_mode TEXT NOT NULL CHECK (payment_split_mode IN ('single_payer', 'individual_split')),
  deadline_at TIMESTAMPTZ NOT NULL,
  status TEXT NOT NULL DEFAULT 'Open' CHECK (status IN ('Open', 'Submitted', 'Expired', 'Cancelled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.group_order_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  group_order_id TEXT NOT NULL REFERENCES public.group_orders(id) ON DELETE CASCADE,
  participant_name TEXT NOT NULL,
  product_id TEXT NOT NULL REFERENCES public.products(id),
  product_name TEXT NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  unit_price NUMERIC(10, 2) NOT NULL CHECK (unit_price >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.corporate_orders (
  id TEXT PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  company_name TEXT NOT NULL,
  gstin TEXT,
  contact_name TEXT NOT NULL,
  contact_phone TEXT NOT NULL,
  building_id TEXT NOT NULL REFERENCES public.buildings(id),
  event_title TEXT NOT NULL,
  event_date DATE NOT NULL,
  time_slot TEXT NOT NULL,
  headcount INTEGER NOT NULL CHECK (headcount >= 10),
  package_name TEXT NOT NULL,
  gross_amount NUMERIC(10, 2) NOT NULL CHECK (gross_amount >= 0),
  bulk_discount_amount NUMERIC(10, 2) NOT NULL DEFAULT 0,
  net_amount NUMERIC(10, 2) NOT NULL CHECK (net_amount >= 0),
  assigned_kitchen TEXT NOT NULL DEFAULT 'Central Kitchen',
  status TEXT NOT NULL DEFAULT 'Pending Approval' CHECK (
    status IN ('Pending Approval', 'Approved', 'Rejected', 'Fulfilled')
  ),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.meal_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscription_meals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.scheduled_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.group_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.group_order_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.corporate_orders ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public read active meal plans" ON public.meal_plans
  FOR SELECT USING (is_active = TRUE OR public.is_staff_or_manager());

CREATE POLICY "Admins manage meal plans" ON public.meal_plans
  FOR ALL USING (public.is_admin_or_owner()) WITH CHECK (public.is_admin_or_owner());

CREATE POLICY "Users manage own subscriptions" ON public.subscriptions
  FOR ALL USING (user_id = auth.uid() OR public.is_admin_or_owner())
  WITH CHECK (user_id = auth.uid() OR public.is_admin_or_owner());

CREATE POLICY "Users manage own scheduled orders" ON public.scheduled_orders
  FOR ALL USING (user_id = auth.uid() OR public.is_staff_or_manager())
  WITH CHECK (user_id = auth.uid() OR public.is_staff_or_manager());

CREATE POLICY "Read open group orders" ON public.group_orders
  FOR SELECT USING (TRUE);

CREATE POLICY "Authenticated create group orders" ON public.group_orders
  FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Read group members" ON public.group_order_members
  FOR SELECT USING (TRUE);

CREATE POLICY "Users read own corporate orders or admins" ON public.corporate_orders
  FOR SELECT USING (user_id = auth.uid() OR public.is_staff_or_manager());

CREATE POLICY "Admins manage corporate orders" ON public.corporate_orders
  FOR ALL USING (public.is_admin_or_owner()) WITH CHECK (public.is_admin_or_owner());
