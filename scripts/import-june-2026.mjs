/**
 * One-time import: June 2026 data from CSV balance sheet.
 * Run: node scripts/import-june-2026.mjs
 *
 * Source: June'26 - Balance Sheet.csv
 *   14 paid flats  ×  ₹2,500 = ₹35,000 collected
 *   Mode: "Cash" → payment_mode:"cash" | "Ingle Ji" → payment_mode:"upi"
 *   Also records the missed May expense (AR-1 Sumpwell Bill, ₹3,351).
 */

import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  "https://enmcvcmowaztagujwzox.supabase.co",
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVubWN2Y21vd2F6dGFndWp3em94Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzkwMDUwMTYsImV4cCI6MjA5NDU4MTAxNn0.6qMIXAoGUbGDY1B2GeGaxvAcTV_CnInyMNcqZ-zJyso"
);

const MONTH = "Jun 2026";

// ── June 2026 paid flats (14) from CSV ────────────────────────────────────────
// Cash     → payment_mode: "cash"
// Ingle Ji → payment_mode: "upi"  (same convention as May script)
const PAID_FLATS = [
  { flat_number: "AR2-103", payment_mode: "cash", collected_by: "supervisor" },
  { flat_number: "AR3-101", payment_mode: "cash", collected_by: "supervisor" },
  { flat_number: "AR3-102", payment_mode: "upi",  collected_by: "supervisor" }, // Ingle Ji
  { flat_number: "AR3-103", payment_mode: "upi",  collected_by: "supervisor" }, // Ingle Ji
  { flat_number: "AR3-104", payment_mode: "cash", collected_by: "supervisor" },
  { flat_number: "AR3-201", payment_mode: "cash", collected_by: "supervisor" },
  { flat_number: "AR3-204", payment_mode: "upi",  collected_by: "supervisor" }, // Ingle Ji
  { flat_number: "AR3-302", payment_mode: "upi",  collected_by: "supervisor" }, // Ingle Ji
  { flat_number: "AR3-401", payment_mode: "upi",  collected_by: "supervisor" }, // Ingle Ji
  { flat_number: "AR3-403", payment_mode: "upi",  collected_by: "supervisor" }, // Ingle Ji
  { flat_number: "AR3-404", payment_mode: "upi",  collected_by: "supervisor" }, // Ingle Ji
  { flat_number: "AR3-501", payment_mode: "upi",  collected_by: "supervisor" }, // Ingle Ji
  { flat_number: "AR3-503", payment_mode: "upi",  collected_by: "supervisor" }, // Ingle Ji
  { flat_number: "AR3-603", payment_mode: "cash", collected_by: "supervisor" },
];

// ── Missed May expense noted in June sheet ────────────────────────────────────
// "AR-1 Sumpwell Bill + Pipeline — Paid for May ₹3,351"
const MAY_EXPENSE = {
  date: "2026-05-31",
  amount: 3351,
  description: "AR-1 Sumpwell Bill + Pipeline",
  category: "maintenance",
  expense_type: "variable",
  paid_by: "supervisor",
  payment_mode: "cash",
};

async function run() {
  // ── 1. Load all flats ──────────────────────────────────────────────────────
  const { data: flats, error: flatsErr } = await supabase
    .from("flats")
    .select("id, flat_number, monthly_amount");

  if (flatsErr) { console.error("Cannot fetch flats:", flatsErr.message); process.exit(1); }

  const flatMap = new Map(flats.map((f) => [f.flat_number, f]));
  console.log(`\nDB has ${flats.length} flats`);
  console.log("Flat numbers in DB:", [...flatMap.keys()].sort().join(", "));

  // ── 2. June 2026 payments ─────────────────────────────────────────────────
  console.log(`\n── Payments (${MONTH}) ──`);

  const { data: existingPay } = await supabase
    .from("payments")
    .select("flat_id")
    .eq("month", MONTH);

  const alreadyPaidIds = new Set((existingPay ?? []).map((p) => p.flat_id));
  console.log(`Already in DB for ${MONTH}: ${alreadyPaidIds.size} payments`);

  const toInsertPay = [];
  for (const entry of PAID_FLATS) {
    const flat = flatMap.get(entry.flat_number);
    if (!flat) {
      console.warn(`  ⚠  ${entry.flat_number} — not found in DB, skipping`);
      continue;
    }
    if (alreadyPaidIds.has(flat.id)) {
      console.log(`  ·  ${entry.flat_number} — already recorded, skipping`);
      continue;
    }
    toInsertPay.push({
      flat_id: flat.id,
      amount: flat.monthly_amount,
      month: MONTH,
      payment_mode: entry.payment_mode,
      collected_by: entry.collected_by,
      date: "2026-06-09",
    });
  }

  if (toInsertPay.length > 0) {
    const { error } = await supabase.from("payments").insert(toInsertPay);
    if (error) { console.error("  ✗ Payment insert error:", error.message); }
    else {
      console.log(`  ✓ Inserted ${toInsertPay.length} new payments:`);
      toInsertPay.forEach((p) => {
        const fn = flats.find((f) => f.id === p.flat_id)?.flat_number ?? p.flat_id;
        console.log(`    - ${fn}  ₹${p.amount}  ${p.payment_mode}`);
      });
    }
  } else {
    console.log("  ✓ Nothing new to insert for payments");
  }

  // ── 3. Missed May expense ──────────────────────────────────────────────────
  console.log(`\n── Missed May expense ──`);

  const { data: existingMayExp } = await supabase
    .from("expenses")
    .select("date, amount, description")
    .eq("date", MAY_EXPENSE.date)
    .eq("amount", MAY_EXPENSE.amount)
    .eq("description", MAY_EXPENSE.description);

  if ((existingMayExp ?? []).length > 0) {
    console.log(`  · AR-1 Sumpwell Bill already recorded, skipping`);
  } else {
    const { error } = await supabase.from("expenses").insert([MAY_EXPENSE]);
    if (error) { console.error("  ✗ May expense insert error:", error.message); }
    else { console.log(`  ✓ Inserted: ₹3,351 — AR-1 Sumpwell Bill + Pipeline (May 2026)`); }
  }

  // ── 4. Balance log for June 2026 ──────────────────────────────────────────
  // Figures taken directly from the CSV balance sheet:
  //   Carry Over from April'26: ₹8,223
  //   Cash Balance:             ₹29,564
  //   Balance with Ingle Ji:    ₹16,010
  //   Current Total Balance:    ₹45,574
  //   Total Expenses:           ₹0
  console.log("\n── Balance log (Jun 2026) ──");

  const { error: balErr } = await supabase.from("balance_log").upsert(
    {
      month: "Jun 2026",
      opening_balance: 8223,
      total_income:    35000,
      total_expenses:  0,
      closing_balance: 45574,
      online_amount:   16010,
      cash_amount:     29564,
    },
    { onConflict: "month" }
  );

  if (balErr) console.error("  ✗ Balance log error:", balErr.message);
  else console.log("  ✓ Upserted balance_log for Jun 2026");

  console.log("\n✅ June 2026 import complete!\n");
}

run();
