-- ============================================================================
-- AetherBite Phase 3 — Core PostgreSQL Schema, Constraints & Order Transaction
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ----------------------------------------------------------------------------
-- Reusable updated_at trigger function
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- ----------------------------------------------------------------------------
-- 1. User & Access Tables
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT UNIQUE,
  full_name TEXT NOT NULL DEFAULT '',
  phone_number TEXT NOT NULL DEFAULT '',
  company_name TEXT NOT NULL DEFAULT '',
  default_building_id TEXT,
  avatar_url TEXT,
  referral_code TEXT UNIQUE NOT NULL,
  referred_by_code TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (
    role IN (
      'customer',
      'super_admin',
      'business_owner',
      'branch_manager',
      'kitchen_manager',
      'delivery_manager',
      'finance_manager',
      'kitchen_staff',
      'delivery_staff'
    )
  ),
  assigned_building_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, role, assigned_building_id)
);

CREATE TABLE IF NOT EXISTS public.role_permissions (
  role TEXT PRIMARY KEY,
  permissions JSONB NOT NULL DEFAULT '[]'::JSONB,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.staff (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  employee_code TEXT UNIQUE NOT NULL,
  staff_role TEXT NOT NULL,
  assigned_building_id TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 2. Buildings, Floors & Saved Office Locations
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.buildings (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  tower_name TEXT NOT NULL,
  business_park TEXT NOT NULL,
  delivery_fee NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (delivery_fee >= 0),
  is_delivery_available BOOLEAN NOT NULL DEFAULT TRUE,
  estimated_transit_minutes INTEGER NOT NULL DEFAULT 8 CHECK (estimated_transit_minutes >= 0),
  max_orders_per_slot INTEGER NOT NULL DEFAULT 40 CHECK (max_orders_per_slot > 0),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.floors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  building_id TEXT NOT NULL REFERENCES public.buildings(id) ON DELETE CASCADE,
  floor_number INTEGER NOT NULL CHECK (floor_number >= 0),
  label TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  UNIQUE (building_id, floor_number)
);

CREATE TABLE IF NOT EXISTS public.office_locations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  label TEXT NOT NULL,
  building_id TEXT NOT NULL REFERENCES public.buildings(id),
  floor_number TEXT NOT NULL,
  office_number TEXT NOT NULL,
  company_name TEXT NOT NULL DEFAULT '',
  customer_name TEXT NOT NULL,
  phone_number TEXT NOT NULL,
  delivery_instructions TEXT NOT NULL DEFAULT '',
  delivery_mode TEXT NOT NULL DEFAULT 'desk' CHECK (delivery_mode IN ('desk', 'reception', 'pickup')),
  is_default BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 3. Categories, Products & Images
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.categories (
  id TEXT PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  icon_name TEXT NOT NULL DEFAULT 'Utensils',
  accent_gradient TEXT NOT NULL DEFAULT 'from-violet-500/30 to-blue-500/20',
  display_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.products (
  id TEXT PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  short_description TEXT NOT NULL DEFAULT '',
  full_description TEXT NOT NULL DEFAULT '',
  category_id TEXT NOT NULL REFERENCES public.categories(id),
  price NUMERIC(10, 2) NOT NULL CHECK (price >= 0),
  discounted_price NUMERIC(10, 2) CHECK (discounted_price IS NULL OR discounted_price >= 0),
  prep_time_minutes INTEGER NOT NULL DEFAULT 12 CHECK (prep_time_minutes > 0),
  is_available BOOLEAN NOT NULL DEFAULT TRUE,
  stock_quantity INTEGER NOT NULL DEFAULT 0 CHECK (stock_quantity >= 0),
  rating NUMERIC(3, 2) NOT NULL DEFAULT 4.80 CHECK (rating >= 0 AND rating <= 5),
  review_count INTEGER NOT NULL DEFAULT 0 CHECK (review_count >= 0),
  popularity_score INTEGER NOT NULL DEFAULT 50,
  dietary_type TEXT NOT NULL DEFAULT 'veg' CHECK (dietary_type IN ('veg', 'non-veg')),
  allergens TEXT[] NOT NULL DEFAULT '{}',
  image_url TEXT,
  image_emoji TEXT NOT NULL DEFAULT '🍽️',
  is_featured BOOLEAN NOT NULL DEFAULT FALSE,
  is_best_seller BOOLEAN NOT NULL DEFAULT FALSE,
  is_recommended BOOLEAN NOT NULL DEFAULT FALSE,
  is_todays_special BOOLEAN NOT NULL DEFAULT FALSE,
  is_trending BOOLEAN NOT NULL DEFAULT FALSE,
  is_combo BOOLEAN NOT NULL DEFAULT FALSE,
  is_corporate_offer BOOLEAN NOT NULL DEFAULT FALSE,
  customizations JSONB NOT NULL DEFAULT '[]'::JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.product_images (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id TEXT NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  storage_path TEXT NOT NULL,
  public_url TEXT NOT NULL,
  is_primary BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 4. Coupons, Carts & Orders
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.coupons (
  code TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  discount_type TEXT NOT NULL CHECK (discount_type IN ('percentage', 'flat')),
  discount_value NUMERIC(10, 2) NOT NULL CHECK (discount_value > 0),
  max_discount NUMERIC(10, 2),
  min_order_amount NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (min_order_amount >= 0),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.carts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  building_id TEXT REFERENCES public.buildings(id),
  coupon_code TEXT REFERENCES public.coupons(code),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.cart_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cart_id UUID NOT NULL REFERENCES public.carts(id) ON DELETE CASCADE,
  product_id TEXT NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  selected_customizations JSONB NOT NULL DEFAULT '[]'::JSONB,
  special_instructions TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.orders (
  id TEXT PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  building_id TEXT NOT NULL REFERENCES public.buildings(id),
  status TEXT NOT NULL DEFAULT 'Order Placed' CHECK (
    status IN (
      'Order Placed',
      'Order Accepted',
      'Preparing',
      'Ready for Pickup',
      'Delivery Assigned',
      'Out for Delivery',
      'Delivered',
      'Cancelled',
      'Rejected'
    )
  ),
  subtotal NUMERIC(10, 2) NOT NULL CHECK (subtotal >= 0),
  discount_amount NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (discount_amount >= 0),
  coupon_code TEXT,
  delivery_fee NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (delivery_fee >= 0),
  tax_amount NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (tax_amount >= 0),
  total_amount NUMERIC(10, 2) NOT NULL CHECK (total_amount >= 0),
  payment_method TEXT NOT NULL CHECK (payment_method IN ('razorpay', 'upi', 'cod')),
  payment_status TEXT NOT NULL DEFAULT 'pending' CHECK (
    payment_status IN ('pending', 'paid', 'failed', 'refunded')
  ),
  delivery_mode TEXT NOT NULL CHECK (delivery_mode IN ('desk', 'reception', 'pickup')),
  delivery_address JSONB NOT NULL,
  estimated_prep_minutes INTEGER NOT NULL DEFAULT 15,
  estimated_delivery_minutes INTEGER NOT NULL DEFAULT 22,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id TEXT NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  product_id TEXT NOT NULL REFERENCES public.products(id),
  product_name_snapshot TEXT NOT NULL,
  unit_price_snapshot NUMERIC(10, 2) NOT NULL CHECK (unit_price_snapshot >= 0),
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  line_total NUMERIC(10, 2) NOT NULL CHECK (line_total >= 0),
  customizations_summary TEXT NOT NULL DEFAULT '',
  special_instructions TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS public.order_status_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id TEXT NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  previous_status TEXT,
  new_status TEXT NOT NULL,
  changed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  note TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 5. Favourites, Preferences, Loyalty, Referrals & Business Settings
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.customer_favourites (
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  product_id TEXT NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, product_id)
);

CREATE TABLE IF NOT EXISTS public.notification_preferences (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  in_app BOOLEAN NOT NULL DEFAULT TRUE,
  email_updates BOOLEAN NOT NULL DEFAULT TRUE,
  whatsapp_updates BOOLEAN NOT NULL DEFAULT TRUE,
  sms_updates BOOLEAN NOT NULL DEFAULT FALSE,
  promotional_marketing BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.loyalty_accounts (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  points_balance INTEGER NOT NULL DEFAULT 0 CHECK (points_balance >= 0),
  tier TEXT NOT NULL DEFAULT 'Silver' CHECK (tier IN ('Silver', 'Gold', 'Platinum')),
  lifetime_credits_earned INTEGER NOT NULL DEFAULT 0 CHECK (lifetime_credits_earned >= 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.referrals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  referrer_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  referred_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  referral_code TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'Credited')),
  reward_points INTEGER NOT NULL DEFAULT 100,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.business_settings (
  id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  brand_name TEXT NOT NULL DEFAULT 'AetherBite Corporate Kitchen',
  minimum_order_amount NUMERIC(10, 2) NOT NULL DEFAULT 149 CHECK (minimum_order_amount >= 0),
  tax_rate_percent NUMERIC(5, 2) NOT NULL DEFAULT 5.00 CHECK (tax_rate_percent >= 0),
  allow_guest_checkout BOOLEAN NOT NULL DEFAULT TRUE,
  is_ordering_paused BOOLEAN NOT NULL DEFAULT FALSE,
  whatsapp_business_number TEXT NOT NULL DEFAULT '919876543210',
  support_email TEXT NOT NULL DEFAULT 'desk-support@aetherbite.in',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.business_hours (
  day_of_week INTEGER PRIMARY KEY CHECK (day_of_week BETWEEN 0 AND 6),
  open_time TIME NOT NULL DEFAULT '07:30',
  close_time TIME NOT NULL DEFAULT '22:30',
  is_closed BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE IF NOT EXISTS public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 6. Indexes for High-Frequency Queries
-- ----------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_products_category ON public.products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_available ON public.products(is_available);
CREATE INDEX IF NOT EXISTS idx_orders_user_created ON public.orders(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_status ON public.orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_building ON public.orders(building_id);
CREATE INDEX IF NOT EXISTS idx_office_locations_user ON public.office_locations(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON public.audit_logs(created_at DESC);

-- ----------------------------------------------------------------------------
-- 7. Triggers
-- ----------------------------------------------------------------------------
DROP TRIGGER IF EXISTS trg_profiles_updated ON public.profiles;
CREATE TRIGGER trg_profiles_updated BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_buildings_updated ON public.buildings;
CREATE TRIGGER trg_buildings_updated BEFORE UPDATE ON public.buildings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_products_updated ON public.products;
CREATE TRIGGER trg_products_updated BEFORE UPDATE ON public.products
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_orders_updated ON public.orders;
CREATE TRIGGER trg_orders_updated BEFORE UPDATE ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_office_locations_updated ON public.office_locations;
CREATE TRIGGER trg_office_locations_updated BEFORE UPDATE ON public.office_locations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Auto-provision profile, default customer role, notification prefs & loyalty account
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  generated_code TEXT;
BEGIN
  generated_code := 'AETHER-' || UPPER(SUBSTRING(REPLACE(NEW.id::TEXT, '-', ''), 1, 6));

  INSERT INTO public.profiles (id, email, full_name, phone_number, referral_code)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', ''),
    COALESCE(NEW.raw_user_meta_data ->> 'phone_number', COALESCE(NEW.phone, '')),
    generated_code
  )
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'customer')
  ON CONFLICT DO NOTHING;

  INSERT INTO public.notification_preferences (user_id)
  VALUES (NEW.id)
  ON CONFLICT (user_id) DO NOTHING;

  INSERT INTO public.loyalty_accounts (user_id, points_balance, tier)
  VALUES (NEW.id, 50, 'Silver')
  ON CONFLICT (user_id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ----------------------------------------------------------------------------
-- 8. Transactional Server-Side Order Creation RPC
--    Enforces: ordering active, product availability, atomic stock deduction,
--    server-side price/discount/delivery/GST calculation & order snapshots.
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.create_verified_order(
  p_building_id TEXT,
  p_delivery_mode TEXT,
  p_payment_method TEXT,
  p_delivery_address JSONB,
  p_items JSONB,
  p_coupon_code TEXT DEFAULT NULL
)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_settings public.business_settings%ROWTYPE;
  v_building public.buildings%ROWTYPE;
  v_coupon public.coupons%ROWTYPE;
  v_item JSONB;
  v_prod public.products%ROWTYPE;
  v_qty INTEGER;
  v_unit_price NUMERIC(10, 2);
  v_line_total NUMERIC(10, 2);
  v_subtotal NUMERIC(10, 2) := 0;
  v_discount NUMERIC(10, 2) := 0;
  v_delivery_fee NUMERIC(10, 2) := 0;
  v_tax NUMERIC(10, 2) := 0;
  v_total NUMERIC(10, 2) := 0;
  v_max_prep INTEGER := 0;
  v_order_id TEXT;
  v_uid UUID := auth.uid();
BEGIN
  SELECT * INTO v_settings FROM public.business_settings WHERE id = 1;
  IF v_settings.is_ordering_paused THEN
    RAISE EXCEPTION 'Ordering is temporarily paused by administrator';
  END IF;

  IF v_uid IS NULL AND NOT v_settings.allow_guest_checkout THEN
    RAISE EXCEPTION 'Please sign in to place an order';
  END IF;

  SELECT * INTO v_building FROM public.buildings WHERE id = p_building_id AND is_active = TRUE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Invalid or inactive building';
  END IF;

  IF p_delivery_mode <> 'pickup' AND NOT v_building.is_delivery_available THEN
    RAISE EXCEPTION 'Delivery is unavailable for %', v_building.name;
  END IF;

  IF jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'Order must contain at least one item';
  END IF;

  -- Lock products and calculate authoritative subtotal
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_qty := (v_item ->> 'quantity')::INTEGER;
    IF v_qty IS NULL OR v_qty <= 0 THEN
      RAISE EXCEPTION 'Invalid item quantity';
    END IF;

    SELECT * INTO v_prod
    FROM public.products
    WHERE id = (v_item ->> 'product_id')
    FOR UPDATE;

    IF NOT FOUND OR NOT v_prod.is_available OR v_prod.stock_quantity < v_qty THEN
      RAISE EXCEPTION 'Product % is unavailable or out of stock', COALESCE(v_prod.name, v_item ->> 'product_id');
    END IF;

    v_unit_price := COALESCE(v_prod.discounted_price, v_prod.price) + COALESCE((v_item ->> 'customization_delta')::NUMERIC, 0);
    v_subtotal := v_subtotal + (v_unit_price * v_qty);
    v_max_prep := GREATEST(v_max_prep, v_prod.prep_time_minutes);

    UPDATE public.products
    SET stock_quantity = stock_quantity - v_qty,
        is_available = CASE WHEN (stock_quantity - v_qty) <= 0 THEN FALSE ELSE is_available END
    WHERE id = v_prod.id;
  END LOOP;

  IF v_subtotal < v_settings.minimum_order_amount THEN
    RAISE EXCEPTION 'Minimum order amount is %', v_settings.minimum_order_amount;
  END IF;

  IF p_coupon_code IS NOT NULL AND LENGTH(TRIM(p_coupon_code)) > 0 THEN
    SELECT * INTO v_coupon
    FROM public.coupons
    WHERE UPPER(code) = UPPER(TRIM(p_coupon_code)) AND is_active = TRUE;

    IF FOUND AND v_subtotal >= v_coupon.min_order_amount THEN
      IF v_coupon.discount_type = 'percentage' THEN
        v_discount := ROUND((v_subtotal * v_coupon.discount_value) / 100.0, 2);
        IF v_coupon.max_discount IS NOT NULL THEN
          v_discount := LEAST(v_discount, v_coupon.max_discount);
        END IF;
      ELSE
        v_discount := LEAST(v_coupon.discount_value, v_subtotal);
      END IF;
    END IF;
  END IF;

  v_delivery_fee := CASE WHEN p_delivery_mode = 'pickup' THEN 0 ELSE v_building.delivery_fee END;
  v_tax := ROUND((GREATEST(0, v_subtotal - v_discount) * v_settings.tax_rate_percent) / 100.0, 2);
  v_total := ROUND(GREATEST(0, v_subtotal - v_discount) + v_delivery_fee + v_tax, 2);

  v_order_id := 'AB-' || TO_CHAR(NOW(), 'YYYY') || '-' || LPAD((FLOOR(RANDOM() * 900000) + 100000)::TEXT, 6, '0');

  INSERT INTO public.orders (
    id, user_id, building_id, status, subtotal, discount_amount, coupon_code,
    delivery_fee, tax_amount, total_amount, payment_method, payment_status,
    delivery_mode, delivery_address, estimated_prep_minutes, estimated_delivery_minutes
  ) VALUES (
    v_order_id, v_uid, p_building_id, 'Order Placed', v_subtotal, v_discount, p_coupon_code,
    v_delivery_fee, v_tax, v_total, p_payment_method, 'pending',
    p_delivery_mode, p_delivery_address, v_max_prep, v_max_prep + v_building.estimated_transit_minutes
  );

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_qty := (v_item ->> 'quantity')::INTEGER;
    SELECT * INTO v_prod FROM public.products WHERE id = (v_item ->> 'product_id');
    v_unit_price := COALESCE(v_prod.discounted_price, v_prod.price) + COALESCE((v_item ->> 'customization_delta')::NUMERIC, 0);
    v_line_total := ROUND(v_unit_price * v_qty, 2);

    INSERT INTO public.order_items (
      order_id, product_id, product_name_snapshot, unit_price_snapshot,
      quantity, line_total, customizations_summary, special_instructions
    ) VALUES (
      v_order_id, v_prod.id, v_prod.name, v_unit_price, v_qty, v_line_total,
      COALESCE(v_item ->> 'customizations_summary', ''),
      COALESCE(v_item ->> 'special_instructions', '')
    );
  END LOOP;

  INSERT INTO public.order_status_history (order_id, previous_status, new_status, changed_by, note)
  VALUES (v_order_id, NULL, 'Order Placed', v_uid, 'Order created via verified checkout');

  INSERT INTO public.audit_logs (actor_id, action, entity_type, entity_id, metadata)
  VALUES (v_uid, 'order_created', 'order', v_order_id, jsonb_build_object('total', v_total, 'building_id', p_building_id));

  RETURN v_order_id;
END;
$$;
