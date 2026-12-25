-- ============================================================================
-- AetherBite Phase 5 — QR Code Office Ordering Schema, RLS & Validation RPC
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.qr_codes (
  id TEXT PRIMARY KEY,
  code TEXT UNIQUE NOT NULL,
  building_id TEXT NOT NULL REFERENCES public.buildings(id) ON DELETE CASCADE,
  tower_name TEXT NOT NULL,
  floor_number TEXT NOT NULL,
  office_number TEXT NOT NULL,
  zone_type TEXT NOT NULL CHECK (
    zone_type IN ('building', 'tower', 'floor', 'office', 'desk', 'reception', 'meeting_room')
  ),
  label TEXT NOT NULL,
  delivery_mode TEXT NOT NULL DEFAULT 'desk' CHECK (delivery_mode IN ('desk', 'reception', 'pickup')),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  scan_count INTEGER NOT NULL DEFAULT 0 CHECK (scan_count >= 0),
  order_count INTEGER NOT NULL DEFAULT 0 CHECK (order_count >= 0),
  revenue_total NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (revenue_total >= 0),
  last_scanned_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.qr_scan_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  qr_code_id TEXT NOT NULL REFERENCES public.qr_codes(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  scanned_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_qr_codes_building ON public.qr_codes(building_id);
CREATE INDEX IF NOT EXISTS idx_qr_codes_code ON public.qr_codes(code);
CREATE INDEX IF NOT EXISTS idx_qr_scan_events_qr ON public.qr_scan_events(qr_code_id, scanned_at DESC);

DROP TRIGGER IF EXISTS trg_qr_codes_updated ON public.qr_codes;
CREATE TRIGGER trg_qr_codes_updated BEFORE UPDATE ON public.qr_codes
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.qr_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.qr_scan_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public read active qr codes" ON public.qr_codes
  FOR SELECT USING (is_active = TRUE OR public.is_staff_or_manager());

CREATE POLICY "Admins manage qr codes" ON public.qr_codes
  FOR ALL USING (public.current_user_has_role(ARRAY['super_admin', 'business_owner', 'branch_manager']))
  WITH CHECK (public.current_user_has_role(ARRAY['super_admin', 'business_owner', 'branch_manager']));

CREATE POLICY "Admins read qr scan events" ON public.qr_scan_events
  FOR SELECT USING (public.is_staff_or_manager());

-- Server-side QR code validation & scan recording RPC
CREATE OR REPLACE FUNCTION public.validate_and_track_qr(p_code TEXT)
RETURNS public.qr_codes
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_qr public.qr_codes%ROWTYPE;
BEGIN
  SELECT * INTO v_qr
  FROM public.qr_codes
  WHERE UPPER(code) = UPPER(TRIM(p_code))
    AND is_active = TRUE
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'QR code "%" is invalid or disabled', p_code;
  END IF;

  UPDATE public.qr_codes
  SET scan_count = scan_count + 1,
      last_scanned_at = NOW()
  WHERE id = v_qr.id
  RETURNING * INTO v_qr;

  INSERT INTO public.qr_scan_events (qr_code_id, user_id)
  VALUES (v_qr.id, auth.uid());

  RETURN v_qr;
END;
$$;
