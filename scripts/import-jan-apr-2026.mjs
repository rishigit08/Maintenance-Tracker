/**
 * One-time import: January – April 2026 historical data from Google Sheets.
 *
 * Run:  node scripts/import-jan-apr-2026.mjs
 *
 * Safe to re-run — every section checks for existing records before inserting.
 *
 * Conventions (matching import-may-2026.mjs):
 *   "Ingle Ji" collection/payment  →  payment_mode: "upi",  collected/paid_by: "supervisor"
 *   "Cash"     collection/payment  →  payment_mode: "cash", collected/paid_by: "supervisor"
 *   blank mode                     →  payment_mode: "cash", collected/paid_by: "supervisor"
 */

import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  "https://enmcvcmowaztagujwzox.supabase.co",
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVubWN2Y21vd2F6dGFndWp3em94Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzkwMDUwMTYsImV4cCI6MjA5NDU4MTAxNn0.6qMIXAoGUbGDY1B2GeGaxvAcTV_CnInyMNcqZ-zJyso"
);

// ─── Payment records ──────────────────────────────────────────────────────────
// amount_override only set where the sheet explicitly states a non-standard amount.

const PAYMENTS = [
  // ── JANUARY 2026 ──────────────────────────────────────────────────────────
  // AR2-103 paid ₹2,500/mo Jan–Apr; rate changed to ₹1,500 from May 2026 onwards
  { flat: "AR2-103", month: "Jan 2026", date: "2026-01-15", mode: "cash", amount_override: 2500 },
  { flat: "AR3-101", month: "Jan 2026", date: "2026-01-15", mode: "cash" },
  { flat: "AR3-102", month: "Jan 2026", date: "2026-01-15", mode: "upi"  },
  { flat: "AR3-103", month: "Jan 2026", date: "2026-01-15", mode: "upi"  },
  { flat: "AR3-104", month: "Jan 2026", date: "2026-01-15", mode: "cash" },
  { flat: "AR3-201", month: "Jan 2026", date: "2026-01-15", mode: "cash" },
  { flat: "AR3-203", month: "Jan 2026", date: "2026-01-15", mode: "cash" }, // partial (500+2000), status=Paid
  { flat: "AR3-204", month: "Jan 2026", date: "2026-01-15", mode: "upi"  },
  { flat: "AR3-302", month: "Jan 2026", date: "2026-01-15", mode: "upi"  },
  { flat: "AR3-303", month: "Jan 2026", date: "2026-01-15", mode: "upi"  },
  { flat: "AR3-402", month: "Jan 2026", date: "2026-01-15", mode: "cash" },
  { flat: "AR3-403", month: "Jan 2026", date: "2026-01-15", mode: "cash" },
  { flat: "AR3-404", month: "Jan 2026", date: "2026-01-15", mode: "upi"  },
  { flat: "AR3-501", month: "Jan 2026", date: "2026-01-15", mode: "cash" },
  { flat: "AR3-503", month: "Jan 2026", date: "2026-01-15", mode: "cash" },
  { flat: "AR3-504", month: "Jan 2026", date: "2026-01-15", mode: "upi"  },
  { flat: "AR3-602", month: "Jan 2026", date: "2026-01-15", mode: "upi"  },
  { flat: "AR3-603", month: "Jan 2026", date: "2026-01-15", mode: "upi"  },
  // Catch-up payment collected in March for Jan dues
  { flat: "AR3-301", month: "Jan 2026", date: "2026-03-31", mode: "upi",  note: "Late — paid in March" },
  { flat: "AR2-603", month: "Jan 2026", date: "2026-03-31", mode: "upi",  note: "Late — paid in March", amount_override: 2000 },

  // ── FEBRUARY 2026 ─────────────────────────────────────────────────────────
  { flat: "AR2-103", month: "Feb 2026", date: "2026-02-15", mode: "cash", amount_override: 2500 },
  { flat: "AR3-101", month: "Feb 2026", date: "2026-02-15", mode: "cash" },
  { flat: "AR3-102", month: "Feb 2026", date: "2026-02-15", mode: "upi"  },
  { flat: "AR3-103", month: "Feb 2026", date: "2026-02-15", mode: "upi"  },
  { flat: "AR3-104", month: "Feb 2026", date: "2026-02-15", mode: "cash" },
  { flat: "AR3-201", month: "Feb 2026", date: "2026-02-15", mode: "cash" },
  { flat: "AR3-204", month: "Feb 2026", date: "2026-02-15", mode: "upi"  },
  { flat: "AR3-302", month: "Feb 2026", date: "2026-02-15", mode: "upi"  },
  { flat: "AR3-303", month: "Feb 2026", date: "2026-02-15", mode: "upi"  },
  { flat: "AR3-401", month: "Feb 2026", date: "2026-02-15", mode: "upi"  },
  { flat: "AR3-402", month: "Feb 2026", date: "2026-02-15", mode: "cash" }, // blank mode → cash
  { flat: "AR3-403", month: "Feb 2026", date: "2026-02-15", mode: "upi"  },
  { flat: "AR3-404", month: "Feb 2026", date: "2026-02-15", mode: "upi"  },
  { flat: "AR3-501", month: "Feb 2026", date: "2026-02-15", mode: "cash" },
  { flat: "AR3-503", month: "Feb 2026", date: "2026-02-15", mode: "cash" },
  { flat: "AR3-504", month: "Feb 2026", date: "2026-02-15", mode: "upi"  },
  { flat: "AR3-603", month: "Feb 2026", date: "2026-02-15", mode: "cash" },
  { flat: "AR3-604", month: "Feb 2026", date: "2026-02-15", mode: "upi"  },
  // Catch-up payments collected in March for Feb dues
  { flat: "AR3-602", month: "Feb 2026", date: "2026-03-31", mode: "upi",  note: "Late — paid in March" },
  { flat: "AR3-203", month: "Feb 2026", date: "2026-03-31", mode: "upi",  note: "Late — paid in March (sheet had typo AR2-203)" },

  // ── MARCH 2026 ────────────────────────────────────────────────────────────
  { flat: "AR2-103", month: "Mar 2026", date: "2026-03-15", mode: "cash", amount_override: 2500 },
  { flat: "AR3-101", month: "Mar 2026", date: "2026-03-15", mode: "cash" },
  { flat: "AR3-102", month: "Mar 2026", date: "2026-03-15", mode: "upi"  },
  { flat: "AR3-103", month: "Mar 2026", date: "2026-03-15", mode: "upi"  },
  { flat: "AR3-104", month: "Mar 2026", date: "2026-03-15", mode: "cash" },
  { flat: "AR3-201", month: "Mar 2026", date: "2026-03-15", mode: "cash" },
  { flat: "AR3-203", month: "Mar 2026", date: "2026-03-15", mode: "upi"  },
  { flat: "AR3-204", month: "Mar 2026", date: "2026-03-15", mode: "upi"  },
  { flat: "AR3-301", month: "Mar 2026", date: "2026-03-15", mode: "upi"  },
  { flat: "AR3-302", month: "Mar 2026", date: "2026-03-15", mode: "upi"  },
  { flat: "AR3-303", month: "Mar 2026", date: "2026-03-15", mode: "upi"  },
  { flat: "AR3-401", month: "Mar 2026", date: "2026-03-15", mode: "upi"  },
  { flat: "AR3-402", month: "Mar 2026", date: "2026-03-15", mode: "cash" }, // blank → cash
  { flat: "AR3-403", month: "Mar 2026", date: "2026-03-15", mode: "upi"  },
  { flat: "AR3-404", month: "Mar 2026", date: "2026-03-15", mode: "upi"  },
  { flat: "AR3-501", month: "Mar 2026", date: "2026-03-15", mode: "cash" },
  { flat: "AR3-503", month: "Mar 2026", date: "2026-03-15", mode: "cash" },
  { flat: "AR3-504", month: "Mar 2026", date: "2026-03-15", mode: "cash" },
  { flat: "AR3-602", month: "Mar 2026", date: "2026-03-15", mode: "upi"  },

  // ── APRIL 2026 ────────────────────────────────────────────────────────────
  { flat: "AR2-103", month: "Apr 2026", date: "2026-04-15", mode: "cash", amount_override: 2500 },
  { flat: "AR3-101", month: "Apr 2026", date: "2026-04-15", mode: "cash" },
  { flat: "AR3-102", month: "Apr 2026", date: "2026-04-15", mode: "upi"  },
  { flat: "AR3-103", month: "Apr 2026", date: "2026-04-15", mode: "upi"  },
  { flat: "AR3-104", month: "Apr 2026", date: "2026-04-15", mode: "cash" },
  { flat: "AR3-201", month: "Apr 2026", date: "2026-04-15", mode: "cash" },
  { flat: "AR3-203", month: "Apr 2026", date: "2026-04-15", mode: "upi"  },
  { flat: "AR3-204", month: "Apr 2026", date: "2026-04-15", mode: "upi"  },
  { flat: "AR3-302", month: "Apr 2026", date: "2026-04-15", mode: "upi"  },
  { flat: "AR3-303", month: "Apr 2026", date: "2026-04-15", mode: "upi"  },
  { flat: "AR3-401", month: "Apr 2026", date: "2026-04-15", mode: "upi"  },
  { flat: "AR3-402", month: "Apr 2026", date: "2026-04-15", mode: "cash" }, // blank → cash
  { flat: "AR3-403", month: "Apr 2026", date: "2026-04-15", mode: "upi"  },
  { flat: "AR3-404", month: "Apr 2026", date: "2026-04-15", mode: "upi"  },
  { flat: "AR3-501", month: "Apr 2026", date: "2026-04-15", mode: "cash" },
  { flat: "AR3-503", month: "Apr 2026", date: "2026-04-15", mode: "cash" },
  { flat: "AR3-504", month: "Apr 2026", date: "2026-04-15", mode: "upi"  },
  { flat: "AR3-603", month: "Apr 2026", date: "2026-04-15", mode: "upi"  },
];

// ─── Expense records ──────────────────────────────────────────────────────────

const EXPENSES = [
  // ── JANUARY 2026 ──────────────────────────────────────────────────────────
  { date: "2026-01-03", amount: 5000,  description: "Housekeeping",                      category: "housekeeping", expense_type: "fixed",    payment_mode: "upi",  paid_by: "supervisor" },
  { date: "2026-01-04", amount: 500,   description: "Trash collection vehicle",           category: "sanitation",   expense_type: "variable", payment_mode: "cash", paid_by: "supervisor" },
  { date: "2026-01-05", amount: 1935,  description: "Lift EB bill",                       category: "electricity",  expense_type: "variable", payment_mode: "cash", paid_by: "supervisor" },
  { date: "2026-01-06", amount: 4000,  description: "Sumpwell motor EB bill",             category: "electricity",  expense_type: "variable", payment_mode: "cash", paid_by: "supervisor" },
  { date: "2026-01-07", amount: 17000, description: "Security salary",                    category: "security",     expense_type: "fixed",    payment_mode: "upi",  paid_by: "supervisor" },
  { date: "2026-01-08", amount: 5000,  description: "Security salary",                    category: "security",     expense_type: "fixed",    payment_mode: "cash", paid_by: "supervisor" },
  { date: "2026-01-09", amount: 5000,  description: "Supervisor (Ingle Ji) salary",       category: "salary",       expense_type: "fixed",    payment_mode: "cash", paid_by: "supervisor" },
  { date: "2026-01-25", amount: 14500, description: "Lift AMC + Lift handle",             category: "maintenance",  expense_type: "variable", payment_mode: "cash", paid_by: "supervisor" },
  { date: "2026-01-29", amount: 1500,  description: "MCCB fix",                           category: "repair",       expense_type: "variable", payment_mode: "cash", paid_by: "supervisor" },
  { date: "2026-01-29", amount: 180,   description: "Watchman maintenance collection",    category: "operational",  expense_type: "variable", payment_mode: "cash", paid_by: "supervisor" },

  // ── FEBRUARY 2026 ─────────────────────────────────────────────────────────
  { date: "2026-02-03", amount: 6000,  description: "Housekeeping",                       category: "housekeeping", expense_type: "fixed",    payment_mode: "upi",  paid_by: "supervisor" },
  { date: "2026-02-04", amount: 500,   description: "Trash collection vehicle",           category: "sanitation",   expense_type: "variable", payment_mode: "upi",  paid_by: "supervisor" },
  { date: "2026-02-08", amount: 2075,  description: "Lift EB bill",                       category: "electricity",  expense_type: "variable", payment_mode: "upi",  paid_by: "supervisor" },
  { date: "2026-02-08", amount: 2223,  description: "Sumpwell motor EB bill",             category: "electricity",  expense_type: "variable", payment_mode: "upi",  paid_by: "supervisor" },
  { date: "2026-02-10", amount: 500,   description: "Chamber cleaning Royal-2",           category: "sanitation",   expense_type: "variable", payment_mode: "upi",  paid_by: "supervisor" },
  { date: "2026-02-10", amount: 700,   description: "ABC motor repairing",                category: "repair",       expense_type: "variable", payment_mode: "upi",  paid_by: "supervisor" },
  { date: "2026-02-10", amount: 700,   description: "Parking leakage repair",             category: "repair",       expense_type: "variable", payment_mode: "upi",  paid_by: "supervisor" },
  { date: "2026-02-10", amount: 24000, description: "Security salary",                    category: "security",     expense_type: "fixed",    payment_mode: "upi",  paid_by: "supervisor" },
  { date: "2026-02-12", amount: 5000,  description: "Supervisor (Ingle Ji) salary",       category: "salary",       expense_type: "fixed",    payment_mode: "upi",  paid_by: "supervisor" },
  { date: "2026-02-15", amount: 4200,  description: "MCCB unit",                          category: "repair",       expense_type: "variable", payment_mode: "cash", paid_by: "supervisor" },

  // ── MARCH 2026 ────────────────────────────────────────────────────────────
  { date: "2026-03-03", amount: 800,   description: "Electrician for MCCB due payment",   category: "repair",       expense_type: "variable", payment_mode: "upi",  paid_by: "supervisor" },
  { date: "2026-03-04", amount: 500,   description: "ABC motor repair (Feb)",             category: "repair",       expense_type: "variable", payment_mode: "upi",  paid_by: "supervisor" },
  { date: "2026-03-05", amount: 23000, description: "Security salary",                    category: "security",     expense_type: "fixed",    payment_mode: "upi",  paid_by: "supervisor" },
  { date: "2026-03-06", amount: 5000,  description: "Supervisor (Ingle Ji) salary",       category: "salary",       expense_type: "fixed",    payment_mode: "upi",  paid_by: "supervisor" },
  { date: "2026-03-07", amount: 6000,  description: "Housekeeping",                       category: "housekeeping", expense_type: "fixed",    payment_mode: "upi",  paid_by: "supervisor" },
  { date: "2026-03-08", amount: 200,   description: "Street light repair",                category: "repair",       expense_type: "variable", payment_mode: "upi",  paid_by: "supervisor" },
  { date: "2026-03-09", amount: 200,   description: "Gate lock",                          category: "operational",  expense_type: "variable", payment_mode: "upi",  paid_by: "supervisor" },
  { date: "2026-03-10", amount: 200,   description: "ABC motor repair (Jan)",             category: "repair",       expense_type: "variable", payment_mode: "upi",  paid_by: "supervisor" },
  { date: "2026-03-11", amount: 3602,  description: "Sumpwell motor EB bill",             category: "electricity",  expense_type: "variable", payment_mode: "upi",  paid_by: "supervisor" },
  { date: "2026-03-12", amount: 1863,  description: "Lift & street light bill",           category: "electricity",  expense_type: "variable", payment_mode: "upi",  paid_by: "supervisor" },
  { date: "2026-03-13", amount: 10000, description: "Lift AMC 1st installment",           category: "maintenance",  expense_type: "variable", payment_mode: "cash", paid_by: "supervisor" },

  // ── APRIL 2026 ────────────────────────────────────────────────────────────
  { date: "2026-04-01", amount: 6000,  description: "Housekeeping",                       category: "housekeeping", expense_type: "fixed",    payment_mode: "upi",  paid_by: "supervisor" },
  { date: "2026-04-02", amount: 24000, description: "Security salary",                    category: "security",     expense_type: "fixed",    payment_mode: "upi",  paid_by: "supervisor" },
  { date: "2026-04-03", amount: 5000,  description: "Supervisor (Ingle Ji) salary",       category: "salary",       expense_type: "fixed",    payment_mode: "upi",  paid_by: "supervisor" },
  { date: "2026-04-04", amount: 2400,  description: "6 Water tankers",                    category: "water",        expense_type: "variable", payment_mode: "upi",  paid_by: "supervisor" },
  { date: "2026-04-05", amount: 600,   description: "Watchman torch + register",          category: "operational",  expense_type: "variable", payment_mode: "cash", paid_by: "supervisor" },
  { date: "2026-04-20", amount: 1863,  description: "Lift and common area light bill",    category: "electricity",  expense_type: "variable", payment_mode: "upi",  paid_by: "supervisor" },
  { date: "2026-04-20", amount: 4218,  description: "Sumpwell motor EB bill",             category: "electricity",  expense_type: "variable", payment_mode: "upi",  paid_by: "supervisor" },
  { date: "2026-04-30", amount: 1600,  description: "4 Water tankers",                    category: "water",        expense_type: "variable", payment_mode: "upi",  paid_by: "supervisor" },
  { date: "2026-04-30", amount: 500,   description: "Trash vehicle",                      category: "sanitation",   expense_type: "variable", payment_mode: "upi",  paid_by: "supervisor" },
];

// ─── Balance log ──────────────────────────────────────────────────────────────
// online_amount = funds held with Ingle Ji (supervisor)
// cash_amount   = cash held directly by treasurer
// Both sum to closing_balance (Current Total Balance in sheet)

const BALANCE_LOG = [
  // Seed entry so Jan 2026 log starts with correct carry-over from Dec 2025
  {
    month: "Dec 2025",
    opening_balance: 0,
    total_income: 0,
    total_expenses: 0,
    closing_balance: 8279,
    online_amount: 0,    // Dec split unknown; treat all as cash
    cash_amount: 8279,
  },
  {
    month: "Jan 2026",
    opening_balance: 8279,
    total_income: 42500,
    total_expenses: 54615,
    closing_balance: 6164,
    online_amount: 3150,  // Balance with Ingle Ji
    cash_amount: 3014,    // Cash in hand
  },
  {
    month: "Feb 2026",
    opening_balance: 6164,
    total_income: 42500,
    total_expenses: 45898,
    closing_balance: 25687,
    online_amount: 16173, // Balance with Ingle Ji
    cash_amount: 9514,    // Cash in hand
  },
  {
    month: "Mar 2026",
    opening_balance: 25678,  // As stated in March sheet (slight rounding vs Feb closing)
    total_income: 55000,
    total_expenses: 51365,
    closing_balance: 32473,
    online_amount: 14659, // Balance with Ingle Ji
    cash_amount: 17814,   // Cash in hand
  },
  {
    month: "Apr 2026",
    opening_balance: 32112,  // As stated in April sheet
    total_income: 45000,
    total_expenses: 46181,
    closing_balance: 28792,
    online_amount: -3422, // Balance with Ingle Ji (negative = building owes him)
    cash_amount: 32214,   // Cash in hand
  },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

function monthDateRange(month) {
  const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  const [mon, yr] = month.split(" ");
  const idx = MONTHS.indexOf(mon);
  const year = parseInt(yr);
  const first = `${yr}-${String(idx + 1).padStart(2, "0")}-01`;
  const lastDay = new Date(year, idx + 1, 0).getDate();
  const last  = `${yr}-${String(idx + 1).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`;
  return { first, last };
}

// ─── Main ─────────────────────────────────────────────────────────────────────

async function run() {
  console.log("\n══════════════════════════════════════════");
  console.log("  Import: Jan – Apr 2026 historical data");
  console.log("══════════════════════════════════════════\n");

  // ── 1. Load flats ──────────────────────────────────────────────────────────
  const { data: flats, error: flatsErr } = await supabase
    .from("flats")
    .select("id, flat_number, monthly_amount");

  if (flatsErr) {
    console.error("✗ Cannot fetch flats:", flatsErr.message);
    process.exit(1);
  }

  const flatMap = new Map(flats.map((f) => [f.flat_number, f]));
  console.log(`DB has ${flats.length} active flats`);
  console.log("Flat numbers:", [...flatMap.keys()].sort().join(", "), "\n");

  // ── 2. Payments ────────────────────────────────────────────────────────────
  console.log("── Payments ──────────────────────────────");

  // Fetch all existing payments for these 4 months in one call
  const { data: existingPay } = await supabase
    .from("payments")
    .select("flat_id, month")
    .in("month", ["Jan 2026", "Feb 2026", "Mar 2026", "Apr 2026"]);

  const paidKey = new Set(
    (existingPay ?? []).map((p) => `${p.flat_id}|${p.month}`)
  );
  console.log(`Existing payment records in DB (Jan–Apr): ${paidKey.size}`);

  const toInsertPay = [];
  for (const entry of PAYMENTS) {
    const flat = flatMap.get(entry.flat);
    if (!flat) {
      console.warn(`  ⚠ ${entry.flat} (${entry.month}) — not found in DB, skipping`);
      continue;
    }
    const key = `${flat.id}|${entry.month}`;
    if (paidKey.has(key)) {
      console.log(`  · ${entry.flat} ${entry.month} — already recorded, skipping`);
      continue;
    }
    toInsertPay.push({
      flat_id: flat.id,
      amount: entry.amount_override ?? flat.monthly_amount,
      month: entry.month,
      payment_mode: entry.mode,
      collected_by: "supervisor",
      date: entry.date,
      notes: entry.note ?? null,
    });
  }

  if (toInsertPay.length > 0) {
    const { error } = await supabase.from("payments").insert(toInsertPay);
    if (error) {
      console.error("  ✗ Payment insert error:", error.message);
    } else {
      console.log(`  ✓ Inserted ${toInsertPay.length} payments`);
      for (const p of toInsertPay) {
        const flatNum = [...flatMap.entries()].find(([, v]) => v.id === p.flat_id)?.[0] ?? p.flat_id;
        console.log(`    + ${flatNum}  ${p.month}  ₹${p.amount.toLocaleString("en-IN")}  (${p.payment_mode})${p.notes ? "  [" + p.notes + "]" : ""}`);
      }
    }
  } else {
    console.log("  ✓ All payments already in DB — nothing to insert");
  }

  // ── 3. Expenses ────────────────────────────────────────────────────────────
  console.log("\n── Expenses ──────────────────────────────");

  const { data: existingExp } = await supabase
    .from("expenses")
    .select("date, amount, description")
    .gte("date", "2026-01-01")
    .lte("date", "2026-04-30");

  const expSet = new Set(
    (existingExp ?? []).map((e) => `${e.date}|${e.amount}|${e.description}`)
  );
  console.log(`Existing expense records in DB (Jan–Apr): ${expSet.size}`);

  const toInsertExp = EXPENSES.filter(
    (e) => !expSet.has(`${e.date}|${e.amount}|${e.description}`)
  );

  if (toInsertExp.length > 0) {
    const { error } = await supabase.from("expenses").insert(toInsertExp);
    if (error) {
      console.error("  ✗ Expense insert error:", error.message);
    } else {
      console.log(`  ✓ Inserted ${toInsertExp.length} expenses:`);
      toInsertExp.forEach((e) =>
        console.log(`    + ${e.date}  ₹${e.amount.toLocaleString("en-IN").padStart(6)}  ${e.description}`)
      );
    }
  } else {
    console.log("  ✓ All expenses already in DB — nothing to insert");
  }

  // ── 4. Balance log ─────────────────────────────────────────────────────────
  console.log("\n── Balance log ───────────────────────────");

  const months = BALANCE_LOG.map((b) => b.month);
  const { data: existingBal } = await supabase
    .from("balance_log")
    .select("month")
    .in("month", months);

  const existingBalMonths = new Set((existingBal ?? []).map((b) => b.month));
  console.log(`Existing balance_log entries: ${existingBalMonths.size} (${[...existingBalMonths].join(", ") || "none"})`);

  const toInsertBal = BALANCE_LOG.filter((b) => !existingBalMonths.has(b.month));

  if (toInsertBal.length > 0) {
    const { error } = await supabase.from("balance_log").insert(toInsertBal);
    if (error) {
      console.error("  ✗ Balance log insert error:", error.message);
    } else {
      console.log(`  ✓ Inserted ${toInsertBal.length} balance log entries:`);
      toInsertBal.forEach((b) =>
        console.log(
          `    + ${b.month}  opening ₹${b.opening_balance.toLocaleString("en-IN")}  closing ₹${b.closing_balance.toLocaleString("en-IN")}  (online ₹${b.online_amount.toLocaleString("en-IN")} / cash ₹${b.cash_amount.toLocaleString("en-IN")})`
        )
      );
    }
  } else {
    console.log("  ✓ All balance log entries already in DB — nothing to insert");
  }

  console.log("\n══════════════════════════════════════════");
  console.log("  ✅  Import complete!");
  console.log("══════════════════════════════════════════\n");
}

run().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
