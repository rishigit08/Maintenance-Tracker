-- Add created_at timestamps to payments and expenses (run once in Supabase SQL Editor).
-- The activity log orders entries latest-first; the date column is date-only, so
-- same-day transactions need a real timestamp to order. New rows default to now();
-- existing rows are backfilled from date so they keep their chronological-by-day order.

ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS created_at timestamptz NOT NULL DEFAULT now();

ALTER TABLE public.expenses ADD COLUMN IF NOT EXISTS created_at timestamptz NOT NULL DEFAULT now();

UPDATE public.payments SET created_at = date::timestamptz + interval '12 hours' WHERE created_at::date <> date;

UPDATE public.expenses SET created_at = date::timestamptz + interval '12 hours' WHERE created_at::date <> date;
