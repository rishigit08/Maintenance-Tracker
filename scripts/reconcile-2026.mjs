/**
 * Reconcile balance_log for Jan–Jun 2026 to the physical balance sheet, under
 * the new additive-offset model (see lib/balance.ts).
 *
 * PREREQUISITE: run scripts/add-balance-adjust-columns.sql first.
 *
 * What it does, per month in chronological order:
 *   base   = previous month's stored closing (split) + this month's ledger
 *            (payments + misc income − expenses, cash-basis by DATE)
 *   adjust = physical sheet figure − base       (a fixed offset)
 *   row    = physical figures + the offset, so syncBalance() reproduces the
 *            physical sheet exactly and any NEW transaction adds on top.
 *
 * June is special: its offset is pinned to the ORIGINAL June ledger (the 14
 * imported flats), so payments you have ALREADY added since reconciliation
 * (e.g. AR2-603's dues) correctly add on top of ₹29,564 / ₹16,010 instead of
 * being cancelled out.
 *
 * Dry-run by default — prints the planned rows and changes nothing.
 * Apply for real:   node scripts/reconcile-2026.mjs --apply
 */

import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  "https://enmcvcmowaztagujwzox.supabase.co",
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVubWN2Y21vd2F6dGFndWp3em94Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzkwMDUwMTYsImV4cCI6MjA5NDU4MTAxNn0.6qMIXAoGUbGDY1B2GeGaxvAcTV_CnInyMNcqZ-zJyso"
);

const APPLY = process.argv.includes("--apply");
const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

// ── Physical balance-sheet figures (cash, online) per month ───────────────────
// Sources: import-jan-apr-2026.mjs (Jan–Apr), user-confirmed (May), June sheet.
const PHYSICAL = {
  "Jan 2026": { cash: 3014,  online: 3150  },
  "Feb 2026": { cash: 9514,  online: 16173 },
  "Mar 2026": { cash: 17814, online: 14659 },
  "Apr 2026": { cash: 32214, online: -3422 },
  "May 2026": { cash: 18064, online: -9841 },
};

// June: fixed offset vs the ORIGINAL ledger (May closing 18,064 / −9,841 plus
// the 14 imported flats: 5 cash + 9 UPI × ₹2,500 = 12,500 cash / 22,500 online).
//   adjust_cash   = 29,564 − (18,064 + 12,500) = −1,000
//   adjust_online = 16,010 − (−9,841 + 22,500) = +3,351
const JUNE = { month: "Jun 2026", adjustCash: -1000, adjustOnline: 3351 };

function prevMonth(month) {
  const [mon, yr] = month.split(" ");
  const i = MONTHS.indexOf(mon);
  return i === 0 ? `${MONTHS[11]} ${+yr - 1}` : `${MONTHS[i - 1]} ${yr}`;
}
function monthRange(month) {
  const [mon, yr] = month.split(" ");
  const i = MONTHS.indexOf(mon);
  const first = `${yr}-${String(i + 1).padStart(2, "0")}-01`;
  const lastDay = new Date(+yr, i + 1, 0).getDate();
  const last = `${yr}-${String(i + 1).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`;
  return { first, last };
}
const sumMode = (rows, mode) =>
  (rows ?? []).filter((r) => r.payment_mode === mode).reduce((s, r) => s + r.amount, 0);

// Carries each month's resulting split forward in-memory so the cascade is
// correct even in dry-run mode (where nothing is persisted between months).
const computed = new Map(); // month → { cash, online, closing }

// Ledger-derived cash/online for a month, carried from prev month's row.
async function computeBase(month) {
  const { first, last } = monthRange(month);
  const pm = prevMonth(month);
  const inMem = computed.get(pm);
  const [prevBal, pay, misc, exp, transfers] = await Promise.all([
    inMem
      ? Promise.resolve({ data: null })
      : supabase.from("balance_log").select("closing_balance, online_amount, cash_amount").eq("month", pm).maybeSingle(),
    supabase.from("payments").select("amount, payment_mode").gte("date", first).lte("date", last),
    supabase.from("custom_income").select("amount, payment_mode").gte("date", first).lte("date", last),
    supabase.from("expenses").select("amount, payment_mode").gte("date", first).lte("date", last),
    supabase.from("balance_transfers").select("amount").eq("month", month),
  ]);

  const prevCash = inMem ? inMem.cash : (prevBal.data?.cash_amount ?? 0);
  const prevOnline = inMem ? inMem.online : (prevBal.data?.online_amount ?? 0);
  const prevClosing = inMem ? inMem.closing : (prevBal.data?.closing_balance ?? 0);

  const upiIncome = sumMode(pay.data, "upi") + sumMode(misc.data, "upi");
  const cashIncome = sumMode(pay.data, "cash") + sumMode(misc.data, "cash");
  const upiExp = sumMode(exp.data, "upi");
  const cashExp = sumMode(exp.data, "cash");
  const transferred = transfers.error ? 0 : (transfers.data ?? []).reduce((s, t) => s + t.amount, 0);

  return {
    prevClosing,
    baseCash: prevCash + cashIncome - cashExp - transferred,
    baseOnline: prevOnline + upiIncome - upiExp + transferred,
    totalIncome: upiIncome + cashIncome,
    totalExpenses: upiExp + cashExp,
  };
}

async function upsert(row) {
  computed.set(row.month, {
    cash: row.cash_amount,
    online: row.online_amount,
    closing: row.closing_balance,
  });
  const fmt = (n) => `₹${Math.round(n).toLocaleString("en-IN")}`;
  console.log(
    `  ${row.month}: cash ${fmt(row.cash_amount)} (adj ${fmt(row.adjust_cash)}) | ` +
    `online ${fmt(row.online_amount)} (adj ${fmt(row.adjust_online)}) | ` +
    `closing ${fmt(row.closing_balance)}`
  );
  if (!APPLY) return;
  const { error } = await supabase.from("balance_log").upsert(row, { onConflict: "month" });
  if (error) { console.error(`    ✗ ${row.month}:`, error.message); process.exit(1); }
}

async function run() {
  console.log(`\n${APPLY ? "APPLYING" : "DRY RUN — no changes"} · reconcile Jan–Jun 2026\n`);

  // Jan → May: pin to physical, store offset so recompute reproduces it.
  for (const month of ["Jan 2026", "Feb 2026", "Mar 2026", "Apr 2026", "May 2026"]) {
    const base = await computeBase(month);
    const target = PHYSICAL[month];
    await upsert({
      month,
      opening_balance: base.prevClosing,
      total_income: base.totalIncome,
      total_expenses: base.totalExpenses,
      closing_balance: target.cash + target.online,
      cash_amount: target.cash,
      online_amount: target.online,
      adjust_cash: target.cash - base.baseCash,
      adjust_online: target.online - base.baseOnline,
    });
  }

  // June: fixed offset vs original ledger; current ledger (incl. any new
  // payments since reconciliation) flows into base and adds on top.
  const jb = await computeBase(JUNE.month);
  const finalCash = jb.baseCash + JUNE.adjustCash;
  const finalOnline = jb.baseOnline + JUNE.adjustOnline;
  await upsert({
    month: JUNE.month,
    opening_balance: jb.prevClosing,
    total_income: jb.totalIncome,
    total_expenses: jb.totalExpenses,
    closing_balance: finalCash + finalOnline,
    cash_amount: finalCash,
    online_amount: finalOnline,
    adjust_cash: JUNE.adjustCash,
    adjust_online: JUNE.adjustOnline,
  });

  console.log(`\n${APPLY ? "✅ Applied." : "ℹ️  Dry run only. Re-run with --apply to write."}\n`);
}

run().catch((e) => { console.error("Fatal:", e); process.exit(1); });
