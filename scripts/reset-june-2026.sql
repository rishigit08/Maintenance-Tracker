-- ============================================================
-- Reset June 2026 data to match the corrected June Balance Sheet
-- Run once in Supabase SQL Editor (Dashboard → SQL Editor → New query)
-- ============================================================

-- ── 1. Add is_active column to flats (if it doesn't exist) ──────────────────
ALTER TABLE public.flats
  ADD COLUMN IF NOT EXISTS is_active boolean NOT NULL DEFAULT true;

-- ── 2. Hide AR3-202 (empty / no active occupant) ────────────────────────────
UPDATE public.flats SET is_active = false WHERE flat_number = 'AR3-202';

-- ── 3. Fix AR2-603 monthly amount (₹1,500, not ₹2,500) ──────────────────────
UPDATE public.flats SET monthly_amount = 1500 WHERE flat_number = 'AR2-603';

-- ── 4. Clear existing June 2026 transaction data ────────────────────────────
DELETE FROM public.payments          WHERE month = 'Jun 2026';
DELETE FROM public.custom_income     WHERE month = 'Jun 2026';
DELETE FROM public.balance_transfers WHERE month = 'Jun 2026';

-- ── 5. Cash payments — 5 flats × ₹2,500 = ₹12,500 ──────────────────────────
INSERT INTO public.payments (flat_id, month, amount, payment_mode, collected_by, date)
SELECT id, 'Jun 2026', 2500, 'cash', 'supervisor', '2026-06-01'
FROM   public.flats
WHERE  flat_number IN ('AR2-103', 'AR3-101', 'AR3-104', 'AR3-201', 'AR3-603');

-- ── 6. UPI / Ingle Ji payments — 9 flats × ₹2,500 = ₹22,500 ────────────────
INSERT INTO public.payments (flat_id, month, amount, payment_mode, collected_by, date)
SELECT id, 'Jun 2026', 2500, 'upi', 'supervisor', '2026-06-01'
FROM   public.flats
WHERE  flat_number IN (
  'AR3-102', 'AR3-103', 'AR3-204', 'AR3-302',
  'AR3-401', 'AR3-403', 'AR3-404', 'AR3-501', 'AR3-503'
);

-- ── 7. Misc income — Sumpwell EB bill + main line pipe repair (June) ─────────
INSERT INTO public.custom_income (description, amount, payment_mode, date, month)
VALUES ('Sumpwell EB bill + main line pipe repair', 3351, 'cash', '2026-06-01', 'Jun 2026');

-- ── 8. Set June 2026 balance_log directly from sheet values ─────────────────
--   Cash (with treasurer)  : ₹29,564
--   Online (with Ingle Ji) : ₹16,010
--   Closing total          : ₹45,574
--   Opening carry-over     : ₹8,223
INSERT INTO public.balance_log
  (month, opening_balance, total_income, total_expenses, closing_balance, online_amount, cash_amount)
VALUES
  ('Jun 2026', 8223, 35000, 0, 45574, 16010, 29564)
ON CONFLICT (month) DO UPDATE SET
  opening_balance = EXCLUDED.opening_balance,
  total_income    = EXCLUDED.total_income,
  total_expenses  = EXCLUDED.total_expenses,
  closing_balance = EXCLUDED.closing_balance,
  online_amount   = EXCLUDED.online_amount,
  cash_amount     = EXCLUDED.cash_amount;
