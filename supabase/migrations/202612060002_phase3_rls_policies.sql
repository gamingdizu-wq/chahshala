-- ============================================================================
-- AetherBite Phase 3 — Row Level Security (RLS) Policies & Role Helpers
-- ============================================================================

CREATE OR REPLACE FUNCTION public.current_user_has_role(p_roles TEXT[])
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles ur
    WHERE ur.user_id = auth.uid()
      AND ur.role = ANY(p_roles)
  );
$$;

CREATE OR REPLACE FUNCTION public.is_admin_or_owner()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.current_user_has_role(ARRAY['super_admin', 'business_owner']);
$$;

CREATE OR REPLACE FUNCTION public.is_staff_or_manager()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.current_user_has_role(
    ARRAY[
      'super_admin',
      'business_owner',
      'branch_manager',
      'kitchen_manager',
      'delivery_manager',
      'finance_manager',
      'kitchen_staff',
      'delivery_staff'
    ]
  );
$$;

-- Enable RLS across all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.role_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.buildings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.floors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.office_locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coupons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.carts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cart_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_status_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customer_favourites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.loyalty_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.referrals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.business_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.business_hours ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- ----------------------------------------------------------------------------
-- Public / Catalog Read Policies
-- ----------------------------------------------------------------------------
CREATE POLICY "Public read active buildings" ON public.buildings
  FOR SELECT USING (is_active = TRUE OR public.is_staff_or_manager());

CREATE POLICY "Admins manage buildings" ON public.buildings
  FOR ALL USING (public.is_admin_or_owner()) WITH CHECK (public.is_admin_or_owner());

CREATE POLICY "Public read floors" ON public.floors
  FOR SELECT USING (is_active = TRUE OR public.is_staff_or_manager());

CREATE POLICY "Public read active categories" ON public.categories
  FOR SELECT USING (is_active = TRUE OR public.is_staff_or_manager());

CREATE POLICY "Admins manage categories" ON public.categories
  FOR ALL USING (public.current_user_has_role(ARRAY['super_admin', 'business_owner', 'branch_manager']))
  WITH CHECK (public.current_user_has_role(ARRAY['super_admin', 'business_owner', 'branch_manager']));

CREATE POLICY "Public read products" ON public.products
  FOR SELECT USING (TRUE);

CREATE POLICY "Admins manage products" ON public.products
  FOR ALL USING (public.current_user_has_role(ARRAY['super_admin', 'business_owner', 'branch_manager']))
  WITH CHECK (public.current_user_has_role(ARRAY['super_admin', 'business_owner', 'branch_manager']));

CREATE POLICY "Public read product images" ON public.product_images
  FOR SELECT USING (TRUE);

CREATE POLICY "Public read active coupons" ON public.coupons
  FOR SELECT USING (is_active = TRUE OR public.is_admin_or_owner());

CREATE POLICY "Public read business settings" ON public.business_settings
  FOR SELECT USING (TRUE);

CREATE POLICY "Admins update business settings" ON public.business_settings
  FOR UPDATE USING (public.is_admin_or_owner()) WITH CHECK (public.is_admin_or_owner());

CREATE POLICY "Public read business hours" ON public.business_hours
  FOR SELECT USING (TRUE);

-- ----------------------------------------------------------------------------
-- Private Customer Records (Strict Ownership Isolation)
-- ----------------------------------------------------------------------------
CREATE POLICY "Users read own profile" ON public.profiles
  FOR SELECT USING (id = auth.uid() OR public.is_admin_or_owner());

CREATE POLICY "Users update own profile" ON public.profiles
  FOR UPDATE USING (id = auth.uid()) WITH CHECK (id = auth.uid());

CREATE POLICY "Users read own roles" ON public.user_roles
  FOR SELECT USING (user_id = auth.uid() OR public.is_admin_or_owner());

CREATE POLICY "Only admins manage roles" ON public.user_roles
  FOR ALL USING (public.is_admin_or_owner()) WITH CHECK (public.is_admin_or_owner());

CREATE POLICY "Users manage own office locations" ON public.office_locations
  FOR ALL USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users manage own favourites" ON public.customer_favourites
  FOR ALL USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users manage own notification preferences" ON public.notification_preferences
  FOR ALL USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users read own loyalty account" ON public.loyalty_accounts
  FOR SELECT USING (user_id = auth.uid() OR public.is_admin_or_owner());

CREATE POLICY "Users read own referrals" ON public.referrals
  FOR SELECT USING (referrer_user_id = auth.uid() OR referred_user_id = auth.uid() OR public.is_admin_or_owner());

-- Carts
CREATE POLICY "Users manage own cart" ON public.carts
  FOR ALL USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users manage own cart items" ON public.cart_items
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.carts c
      WHERE c.id = cart_items.cart_id AND c.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.carts c
      WHERE c.id = cart_items.cart_id AND c.user_id = auth.uid()
    )
  );

-- Orders (Customers read only own orders; cannot mutate status/payments directly)
CREATE POLICY "Customers read own orders or staff read" ON public.orders
  FOR SELECT USING (user_id = auth.uid() OR public.is_staff_or_manager());

CREATE POLICY "Staff update orders" ON public.orders
  FOR UPDATE USING (public.is_staff_or_manager())
  WITH CHECK (public.is_staff_or_manager());

CREATE POLICY "Read order items for own or staff orders" ON public.order_items
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = order_items.order_id
        AND (o.user_id = auth.uid() OR public.is_staff_or_manager())
    )
  );

CREATE POLICY "Read order status history for own or staff orders" ON public.order_status_history
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = order_status_history.order_id
        AND (o.user_id = auth.uid() OR public.is_staff_or_manager())
    )
  );

CREATE POLICY "Admins read audit logs" ON public.audit_logs
  FOR SELECT USING (public.is_admin_or_owner());
