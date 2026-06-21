import { supabase } from "@/lib/supabase";
import {
  getFirstDayOfMonth,
  getLastDayOfMonth,
  getPreviousMonth,
  getCurrentMonth,
  getMonthRange,
} from "@/lib/formatters";

/**
 * Treasury balances are cash-basis: income and expenses are recognised by the
 * DATE money actually moved (not the month a due covers). So paying an old due
 * today lands the cash in the current month, while the due's own month only
 * loses its "pending" status. See syncBalance callers in the income/expenses
 * screens — they always sync the month of the transaction *date*.
 *
 * Reconciliation model — "seed + new entries":
 *   A month may carry a manual reconciliation against the physical balance
 *   sheet, stored as a fixed OFFSET (adjust_cash / adjust_online):
 *
 *     cash   = prev cash   + cash income  - cash expenses  - transfers + adjust_cash
 *     online = prev online + UPI income   - UPI expenses   + transfers + adjust_online
 *
 *   The offset is the gap between the physical sheet and the ledger at the
 *   moment of reconciliation. Because it is a fixed number, any NEW transaction
 *   recorded afterwards adds straight on top of the reconciled figure (it flows
 *   into the income/expense sums) without re-touching the offset. This is why
 *   reconciled months stay correct as you keep entering payments.
 */

interface MonthBase {
  prevClosing: number;
  baseCash: number;
  baseOnline: number;
  totalIncome: number;
  totalExpenses: number;
}

/**
 * Computes a month's ledger-derived cash / online split (cash-basis, by date),
 * carried forward from the previous month's stored closing — BEFORE applying
 * any manual reconciliation offset.
 */
async function computeMonthBase(month: string): Promise<MonthBase> {
  const prevMonth = getPreviousMonth(month);
  const firstDay = getFirstDayOfMonth(month);
  const lastDay = getLastDayOfMonth(month);

  const [prevBalRes, paymentsRes, miscRes, expensesRes, transfersRes] = await Promise.all([
    supabase
      .from("balance_log")
      .select("closing_balance, online_amount, cash_amount")
      .eq("month", prevMonth)
      .maybeSingle(),
    supabase
      .from("payments")
      .select("amount, payment_mode")
      .gte("date", firstDay)
      .lte("date", lastDay),
    supabase
      .from("custom_income")
      .select("amount, payment_mode")
      .gte("date", firstDay)
      .lte("date", lastDay),
    supabase
      .from("expenses")
      .select("amount, payment_mode")
      .gte("date", firstDay)
      .lte("date", lastDay),
    supabase
      .from("balance_transfers")
      .select("amount")
      .eq("month", month),
  ]);

  const prevClosing = (prevBalRes.data?.closing_balance ?? 0) as number;
  const prevOnline  = (prevBalRes.data?.online_amount  ?? 0) as number;
  const prevCash    = (prevBalRes.data?.cash_amount    ?? 0) as number;

  const payments  = paymentsRes.data  ?? [];
  const misc      = miscRes.data      ?? [];
  const expenses  = expensesRes.data  ?? [];
  const transfers = transfersRes.error ? [] : (transfersRes.data ?? []);

  const sum = (arr: { amount: number; payment_mode: string }[], mode: string) =>
    arr.filter((x) => x.payment_mode === mode).reduce((s, x) => s + x.amount, 0);

  const upiIncome    = sum(payments, "upi")  + sum(misc, "upi");
  const cashIncome   = sum(payments, "cash") + sum(misc, "cash");
  const upiExpenses  = sum(expenses, "upi");
  const cashExpenses = sum(expenses, "cash");
  // Balance transfers move money from cash → online (net closing unchanged).
  const transferred = (transfers as { amount: number }[]).reduce(
    (s, t) => s + t.amount,
    0
  );

  return {
    prevClosing,
    baseCash:   prevCash   + cashIncome - cashExpenses - transferred,
    baseOnline: prevOnline + upiIncome  - upiExpenses  + transferred,
    totalIncome:  upiIncome + cashIncome,
    totalExpenses: upiExpenses + cashExpenses,
  };
}

/**
 * Recomputes balance_log for the given month from transaction data plus any
 * stored reconciliation offset, and upserts the result. Call this after any
 * payment / expense / transfer change for the month of that transaction's DATE.
 *
 * The reconciliation offset (adjust_cash / adjust_online) is read and preserved
 * — recomputing never discards a manual reconciliation.
 */
export async function syncBalance(month: string): Promise<void> {
  const existing = await supabase
    .from("balance_log")
    .select("adjust_cash, adjust_online")
    .eq("month", month)
    .maybeSingle();

  const adjustCash   = (existing.data?.adjust_cash   ?? 0) as number;
  const adjustOnline = (existing.data?.adjust_online ?? 0) as number;

  const base = await computeMonthBase(month);
  const finalCash   = base.baseCash   + adjustCash;
  const finalOnline = base.baseOnline + adjustOnline;

  await supabase.from("balance_log").upsert(
    {
      month,
      opening_balance: base.prevClosing,
      total_income:    base.totalIncome,
      total_expenses:  base.totalExpenses,
      closing_balance: finalCash + finalOnline,
      online_amount:   finalOnline,
      cash_amount:     finalCash,
      adjust_cash:     adjustCash,
      adjust_online:   adjustOnline,
    },
    { onConflict: "month" }
  );
}

/**
 * Re-syncs balance_log for every month from `fromMonth` up to and including the
 * current month, in chronological order, so each month picks up the corrected
 * closing of the one before it. Runs sequentially — the cascade is order
 * dependent and must not be parallelised.
 */
export async function syncBalanceForward(fromMonth: string): Promise<void> {
  const months = getMonthRange(fromMonth, getCurrentMonth());
  for (const m of months) {
    await syncBalance(m);
  }
}

/**
 * Reconciles a month to physical balance-sheet figures. Stores the gap between
 * those figures and the current ledger as a fixed offset, then cascades forward
 * so later months pick up the corrected closing. New transactions recorded
 * after this add straight on top of the reconciled figures.
 */
export async function saveManualBalance(
  month: string,
  cashAmount: number,
  onlineAmount: number
): Promise<void> {
  const base = await computeMonthBase(month);
  const adjustCash   = cashAmount   - base.baseCash;
  const adjustOnline = onlineAmount - base.baseOnline;

  await supabase.from("balance_log").upsert(
    {
      month,
      opening_balance: base.prevClosing,
      total_income:    base.totalIncome,
      total_expenses:  base.totalExpenses,
      closing_balance: cashAmount + onlineAmount,
      online_amount:   onlineAmount,
      cash_amount:     cashAmount,
      adjust_cash:     adjustCash,
      adjust_online:   adjustOnline,
    },
    { onConflict: "month" }
  );

  await syncBalanceForward(month);
}
