-- ============================================================
-- Add reconciliation-offset columns to balance_log.
-- Run once in Supabase SQL Editor BEFORE running reconcile-2026.mjs.
--
-- adjust_cash / adjust_online hold the fixed gap between the physical
-- balance sheet and the ledger at the moment a month was reconciled.
-- syncBalance() adds them on top of the computed cash/online so new
-- transactions build on the reconciled figure instead of wiping it.
-- ============================================================

ALTER TABLE public.balance_log
  ADD COLUMN IF NOT EXISTS adjust_cash   numeric NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS adjust_online numeric NOT NULL DEFAULT 0;

-- The old freeze-style override columns are no longer used by the app.
-- They are left in place (harmless) — drop them only if you are sure
-- nothing else reads them:
-- ALTER TABLE public.balance_log DROP COLUMN IF EXISTS manual_cash;
-- ALTER TABLE public.balance_log DROP COLUMN IF EXISTS manual_online;
