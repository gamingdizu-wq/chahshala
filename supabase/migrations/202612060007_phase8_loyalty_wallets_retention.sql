-- ============================================================================
-- AetherBite Phase 8 — Loyalty, Referrals, Corporate Wallets & Retention
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.loyalty_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  points_delta INTEGER NOT NULL,
  transaction_type TEXT NOT NULL CHECK (
    transaction_type IN ('order_earn', 'redeem', 'first_order', 'birthday', 'referral', 'adjustment')
  ),
  idempotency_key TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, idempotency_key)
);

CREATE TABLE IF NOT EXISTS public.corporate_wallets (
  id TEXT PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  employee_name TEXT NOT NULL,
  employee_email TEXT NOT NULL,
  company_name TEXT NOT NULL,
  balance NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (balance >= 0),
  daily_limit NUMERIC(10, 2) NOT NULL DEFAULT 300 CHECK (daily_limit >= 0),
  monthly_limit NUMERIC(10, 2) NOT NULL DEFAULT 5000 CHECK (monthly_limit >= 0),
  daily_spent NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (daily_spent >= 0),
  monthly_spent NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (monthly_spent >= 0),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.wallet_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  wallet_id TEXT NOT NULL REFERENCES public.corporate_wallets(id) ON DELETE CASCADE,
  amount NUMERIC(10, 2) NOT NULL,
  direction TEXT NOT NULL CHECK (direction IN ('credit', 'debit')),
  order_id TEXT REFERENCES public.orders(id) ON DELETE SET NULL,
  description TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.retention_campaigns (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  target_segment TEXT NOT NULL CHECK (target_segment IN ('inactive_14d', 'repeat_vip', 'all_consented')),
  channel TEXT NOT NULL CHECK (channel IN ('in_app', 'whatsapp', 'email')),
  promo_code TEXT,
  sent_count INTEGER NOT NULL DEFAULT 0,
  conversion_count INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'Active' CHECK (status IN ('Draft', 'Active', 'Completed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.loyalty_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.corporate_wallets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wallet_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.retention_campaigns ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users read own loyalty transactions" ON public.loyalty_transactions
  FOR SELECT USING (user_id = auth.uid() OR public.is_admin_or_owner());

CREATE POLICY "Users read own corporate wallet" ON public.corporate_wallets
  FOR SELECT USING (user_id = auth.uid() OR public.is_admin_or_owner());

CREATE POLICY "Admins manage corporate wallets" ON public.corporate_wallets
  FOR ALL USING (public.is_admin_or_owner()) WITH CHECK (public.is_admin_or_owner());

CREATE POLICY "Users read own wallet transactions" ON public.wallet_transactions
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.corporate_wallets cw
      WHERE cw.id = wallet_transactions.wallet_id
        AND (cw.user_id = auth.uid() OR public.is_admin_or_owner())
    )
  );

CREATE POLICY "Admins manage retention campaigns" ON public.retention_campaigns
  FOR ALL USING (public.is_admin_or_owner()) WITH CHECK (public.is_admin_or_owner());

-- Transactional server-side corporate wallet spend RPC (Business Rule #39)
CREATE OR REPLACE FUNCTION public.debit_corporate_wallet(
  p_wallet_id TEXT,
  p_amount NUMERIC,
  p_order_id TEXT
)
RETURNS NUMERIC
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_wallet public.corporate_wallets%ROWTYPE;
BEGIN
  IF p_amount <= 0 THEN
    RAISE EXCEPTION 'Wallet debit amount must be positive';
  END IF;

  SELECT * INTO v_wallet
  FROM public.corporate_wallets
  WHERE id = p_wallet_id
  FOR UPDATE;

  IF NOT FOUND OR NOT v_wallet.is_active THEN
    RAISE EXCEPTION 'Corporate wallet is inactive or not found';
  END IF;

  IF v_wallet.balance < p_amount THEN
    RAISE EXCEPTION 'Insufficient corporate wallet balance';
  END IF;

  IF (v_wallet.daily_spent + p_amount) > v_wallet.daily_limit THEN
    RAISE EXCEPTION 'Exceeds daily corporate wallet spending limit';
  END IF;

  IF (v_wallet.monthly_spent + p_amount) > v_wallet.monthly_limit THEN
    RAISE EXCEPTION 'Exceeds monthly corporate wallet spending limit';
  END IF;

  UPDATE public.corporate_wallets
  SET balance = balance - p_amount,
      daily_spent = daily_spent + p_amount,
      monthly_spent = monthly_spent + p_amount,
      updated_at = NOW()
  WHERE id = v_wallet.id;

  INSERT INTO public.wallet_transactions (wallet_id, amount, direction, order_id, description)
  VALUES (v_wallet.id, p_amount, 'debit', p_order_id, 'Order meal debit');

  RETURN v_wallet.balance - p_amount;
END;
$$;
