import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  "https://enmcvcmowaztagujwzox.supabase.co",
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVubWN2Y21vd2F6dGFndWp3em94Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzkwMDUwMTYsImV4cCI6MjA5NDU4MTAxNn0.6qMIXAoGUbGDY1B2GeGaxvAcTV_CnInyMNcqZ-zJyso"
);

async function run() {
  // Insert cash → online transfer for 12 Jun 2026
  const { error: insertErr } = await supabase.from("balance_transfers").insert({
    month: "Jun 2026",
    date: "2026-06-12",
    amount: 27500,
  });
  if (insertErr) { console.error("Insert error:", insertErr.message); process.exit(1); }
  console.log("Inserted ₹27,500 transfer");

  // Re-sync June balance
  const { getFirstDayOfMonth, getLastDayOfMonth, getPreviousMonth } = await import("./sync-helpers.mjs").catch(() => null) ?? {};

  // Inline sync logic
  const month = "Jun 2026";
  const prevMonth = "May 2026";
  const firstDay = "2026-06-01";
  const lastDay = "2026-06-30";

  const [prevBalRes, paymentsRes, miscRes, expensesRes, transfersRes] = await Promise.all([
    supabase.from("balance_log").select("closing_balance, online_amount, cash_amount").eq("month", prevMonth).maybeSingle(),
    supabase.from("payments").select("amount, payment_mode").gte("date", firstDay).lte("date", lastDay),
    supabase.from("custom_income").select("amount, payment_mode").gte("date", firstDay).lte("date", lastDay),
    supabase.from("expenses").select("amount, payment_mode").gte("date", firstDay).lte("date", lastDay),
    supabase.from("balance_transfers").select("amount").eq("month", month),
  ]);

  const prevClosing = prevBalRes.data?.closing_balance ?? 0;
  const prevOnline  = prevBalRes.data?.online_amount ?? 0;
  const prevCash    = prevBalRes.data?.cash_amount ?? 0;

  const payments  = paymentsRes.data ?? [];
  const misc      = miscRes.data ?? [];
  const expenses  = expensesRes.data ?? [];
  const transfers = transfersRes.data ?? [];

  const sum = (arr, mode) => arr.filter(x => x.payment_mode === mode).reduce((s, x) => s + x.amount, 0);

  const upiIncome    = sum(payments, "upi")  + sum(misc, "upi");
  const cashIncome   = sum(payments, "cash") + sum(misc, "cash");
  const upiExpenses  = sum(expenses, "upi");
  const cashExpenses = sum(expenses, "cash");
  const transferred  = transfers.reduce((s, t) => s + t.amount, 0);

  const totalIncome   = upiIncome + cashIncome;
  const totalExpenses = upiExpenses + cashExpenses;

  const newLog = {
    month,
    opening_balance: prevClosing,
    total_income:    totalIncome,
    total_expenses:  totalExpenses,
    closing_balance: prevClosing + totalIncome - totalExpenses,
    online_amount:   prevOnline + upiIncome  - upiExpenses + transferred,
    cash_amount:     prevCash   + cashIncome - cashExpenses - transferred,
  };

  const { error: upsertErr } = await supabase.from("balance_log").upsert(newLog, { onConflict: "month" });
  if (upsertErr) { console.error("Upsert error:", upsertErr.message); process.exit(1); }

  console.log("June balance re-synced:");
  console.log(`  Online: ₹${newLog.online_amount} (was ₹15,159, now +₹27,500 = ₹${newLog.online_amount})`);
  console.log(`  Cash:   ₹${newLog.cash_amount}`);
  console.log(`  Closing:₹${newLog.closing_balance}`);
}

run().catch(console.error);
