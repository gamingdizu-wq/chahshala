-- ============================================================================
-- AetherBite Phase 11 — Inventory, Suppliers, Finance, P&L, Refunds & Invoices
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.suppliers (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  contact_person TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT 'Produce & Dairy',
  gstin TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.inventory (
  id TEXT PRIMARY KEY,
  sku TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  unit TEXT NOT NULL DEFAULT 'kg',
  current_stock NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (current_stock >= 0),
  reorder_level NUMERIC(12, 2) NOT NULL DEFAULT 10 CHECK (reorder_level >= 0),
  unit_cost NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (unit_cost >= 0),
  supplier_id TEXT REFERENCES public.suppliers(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.inventory_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  inventory_id TEXT NOT NULL REFERENCES public.inventory(id) ON DELETE CASCADE,
  delta NUMERIC(12, 2) NOT NULL,
  resulting_stock NUMERIC(12, 2) NOT NULL CHECK (resulting_stock >= 0),
  transaction_type TEXT NOT NULL CHECK (
    transaction_type IN ('purchase', 'adjustment', 'wastage', 'sale', 'restock')
  ),
  note TEXT NOT NULL DEFAULT '',
  actor_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.purchase_entries (
  id TEXT PRIMARY KEY,
  supplier_id TEXT NOT NULL REFERENCES public.suppliers(id),
  inventory_id TEXT NOT NULL REFERENCES public.inventory(id),
  quantity NUMERIC(12, 2) NOT NULL CHECK (quantity > 0),
  unit_cost NUMERIC(10, 2) NOT NULL CHECK (unit_cost >= 0),
  total_cost NUMERIC(12, 2) NOT NULL CHECK (total_cost >= 0),
  invoice_ref TEXT NOT NULL DEFAULT '',
  purchased_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.wastage_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  inventory_id TEXT NOT NULL REFERENCES public.inventory(id),
  quantity NUMERIC(12, 2) NOT NULL CHECK (quantity > 0),
  estimated_loss NUMERIC(10, 2) NOT NULL CHECK (estimated_loss >= 0),
  reason TEXT NOT NULL,
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.expenses (
  id TEXT PRIMARY KEY,
  category TEXT NOT NULL CHECK (
    category IN (
      'Staff Expenses',
      'Food Purchasing',
      'Packaging Expenses',
      'Delivery Expenses',
      'Rent',
      'Utilities',
      'Marketing Expenses',
      'Other Operating Costs'
    )
  ),
  description TEXT NOT NULL,
  amount NUMERIC(12, 2) NOT NULL CHECK (amount >= 0),
  building_id TEXT REFERENCES public.buildings(id),
  expense_date DATE NOT NULL DEFAULT CURRENT_DATE,
  recorded_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.refunds (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL REFERENCES public.orders(id),
  amount NUMERIC(10, 2) NOT NULL CHECK (amount > 0),
  reason TEXT NOT NULL,
  payment_method TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Processed' CHECK (status IN ('Pending', 'Processed', 'Failed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.invoices (
  invoice_number TEXT PRIMARY KEY,
  order_id TEXT REFERENCES public.orders(id),
  company_name TEXT NOT NULL,
  gstin TEXT,
  billing_address TEXT NOT NULL DEFAULT '',
  taxable_amount NUMERIC(12, 2) NOT NULL CHECK (taxable_amount >= 0),
  cgst_amount NUMERIC(10, 2) NOT NULL DEFAULT 0,
  sgst_amount NUMERIC(10, 2) NOT NULL DEFAULT 0,
  total_amount NUMERIC(12, 2) NOT NULL CHECK (total_amount >= 0),
  issued_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.suppliers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.purchase_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wastage_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.refunds ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Finance and managers access operations" ON public.suppliers
  FOR ALL USING (public.current_user_has_role(ARRAY['super_admin', 'business_owner', 'finance_manager', 'branch_manager']))
  WITH CHECK (public.current_user_has_role(ARRAY['super_admin', 'business_owner', 'finance_manager', 'branch_manager']));

CREATE POLICY "Finance and managers access inventory" ON public.inventory
  FOR ALL USING (public.current_user_has_role(ARRAY['super_admin', 'business_owner', 'finance_manager', 'branch_manager', 'kitchen_manager']))
  WITH CHECK (public.current_user_has_role(ARRAY['super_admin', 'business_owner', 'finance_manager', 'branch_manager', 'kitchen_manager']));

CREATE POLICY "Staff read inventory transactions" ON public.inventory_transactions
  FOR SELECT USING (public.is_staff_or_manager());

CREATE POLICY "Finance managers access expenses" ON public.expenses
  FOR ALL USING (public.current_user_has_role(ARRAY['super_admin', 'business_owner', 'finance_manager']))
  WITH CHECK (public.current_user_has_role(ARRAY['super_admin', 'business_owner', 'finance_manager']));

CREATE POLICY "Finance managers access refunds" ON public.refunds
  FOR ALL USING (public.current_user_has_role(ARRAY['super_admin', 'business_owner', 'finance_manager']))
  WITH CHECK (public.current_user_has_role(ARRAY['super_admin', 'business_owner', 'finance_manager']));

CREATE POLICY "Finance managers access invoices" ON public.invoices
  FOR ALL USING (public.current_user_has_role(ARRAY['super_admin', 'business_owner', 'finance_manager', 'branch_manager']))
  WITH CHECK (public.current_user_has_role(ARRAY['super_admin', 'business_owner', 'finance_manager', 'branch_manager']));

-- Transactional stock adjustment preventing negative stock (Business Rules #24 & #25)
CREATE OR REPLACE FUNCTION public.adjust_inventory_stock(
  p_inventory_id TEXT,
  p_delta NUMERIC,
  p_tx_type TEXT,
  p_note TEXT DEFAULT ''
)
RETURNS NUMERIC
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_item public.inventory%ROWTYPE;
  v_next NUMERIC;
BEGIN
  SELECT * INTO v_item FROM public.inventory WHERE id = p_inventory_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Inventory item % not found', p_inventory_id;
  END IF;

  v_next := v_item.current_stock + p_delta;
  IF v_next < 0 THEN
    RAISE EXCEPTION 'Insufficient stock for % (current: %, delta: %)', v_item.name, v_item.current_stock, p_delta;
  END IF;

  UPDATE public.inventory SET current_stock = v_next, updated_at = NOW() WHERE id = p_inventory_id;

  INSERT INTO public.inventory_transactions (inventory_id, delta, resulting_stock, transaction_type, note, actor_id)
  VALUES (p_inventory_id, p_delta, v_next, p_tx_type, p_note, auth.uid());

  RETURN v_next;
END;
$$;
