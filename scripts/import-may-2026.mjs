/**
 * One-time import: May 2026 data from Google Sheet
 * Run: node scripts/import-may-2026.mjs
 */

import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  "https://enmcvcmowaztagujwzox.supabase.co",
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVubWN2Y21vd2F6dGFndWp3em94Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzkwMDUwMTYsImV4cCI6MjA5NDU4MTAxNn0.6qMIXAoGUbGDY1B2GeGaxvAcTV_CnInyMNcqZ-zJyso"
);

const MONTH = "May 2026";

// 17 paid flats from sheet
// Mode: "Cash" → cash | "Ingle Ji" → upi (online via supervisor)
const PAID_FLATS = [
  { flat_number: "AR2-103", payment_mode: "cash", collected_by: "supervisor" },
  { flat_number: "AR3-101", payment_mode: "cash", collected_by: "supervisor" },
  { flat_number: "AR3-102", payment_mode: "upi",  collected_by: "supervisor" },
  { flat_number: "AR3-103", payment_mode: "upi",  collected_by: "supervisor" },
  { flat_number: "AR3-104", payment_mode: "cash", collected_by: "supervisor" },
  { flat_number: "AR3-201", payment_mode: "cash", collected_by: "supervisor" },
  { flat_number: "AR3-203", payment_mode: "upi",  collected_by: "supervisor" },
  { flat_number: "AR3-204", payment_mode: "upi",  collected_by: "supervisor" },
  { flat_number: "AR3-302", payment_mode: "upi",  collected_by: "supervisor" },
  { flat_number: "AR3-303", payment_mode: "upi",  collected_by: "supervisor" },
  { flat_number: "AR3-401", payment_mode: "upi",  collected_by: "supervisor" },
  { flat_number: "AR3-402", payment_mode: "upi",  collected_by: "supervisor" },
  { flat_number: "AR3-403", payment_mode: "upi",  collected_by: "supervisor" },
  { flat_number: "AR3-404", payment_mode: "upi",  collected_by: "supervisor" },
  { flat_number: "AR3-501", payment_mode: "upi",  collected_by: "supervisor" },
  { flat_number: "AR3-503", payment_mode: "upi",  collected_by: "supervisor" },
  { flat_number: "AR3-603", payment_mode: "cash", collected_by: "supervisor" },
];

// 9 expenses from sheet
// Mode "Ingle Ji" → upi, supervisor | Mode "Cash" → cash, supervisor
const EXPENSES = [
  { date: "2026-05-01", amount: 4800,  description: "12 Water Tankers",      category: "water",        expense_type: "variable", paid_by: "supervisor", payment_mode: "upi"  },
  { date: "2026-05-02", amount: 6000,  description: "Housekeeping",           category: "housekeeping", expense_type: "fixed",    paid_by: "supervisor", payment_mode: "upi"  },
  { date: "2026-05-03", amount: 24000, description: "Security Salary",        category: "security",     expense_type: "fixed",    paid_by: "supervisor", payment_mode: "upi"  },
  { date: "2026-05-04", amount: 2000,  description: "AR3 premises cleaning",  category: "cleaning",     expense_type: "variable", paid_by: "supervisor", payment_mode: "cash" },
  { date: "2026-05-05", amount: 1250,  description: "Common Garden Cleaning", category: "cleaning",     expense_type: "variable", paid_by: "supervisor", payment_mode: "cash" },
  { date: "2026-05-06", amount: 2255,  description: "Building EB bill",       category: "electricity",  expense_type: "fixed",    paid_by: "supervisor", payment_mode: "upi"  },
  { date: "2026-05-07", amount: 4203,  description: "Sumpwell EB bill",       category: "electricity",  expense_type: "fixed",    paid_by: "supervisor", payment_mode: "upi"  },
  { date: "2026-05-08", amount: 3500,  description: "Water pipe repair",      category: "maintenance",  expense_type: "variable", paid_by: "supervisor", payment_mode: "upi"  },
  { date: "2026-05-09", amount: 5000,  description: "Ingle Ji salary",        category: "salary",       expense_type: "fixed",    paid_by: "supervisor", payment_mode: "upi"  },
];

async function run() {
  // ── 1. Load all flats ──────────────────────────────────────────────────────
  const { data: flats, error: flatsErr } = await supabase
    .from("flats")
    .select("id, flat_number, monthly_amount");

  if (flatsErr) { console.error("Cannot fetch flats:", flatsErr.message); process.exit(1); }

  const flatMap = new Map(flats.map((f) => [f.flat_number, f]));
  console.log(`\nDB has ${flats.length} flats`);
  console.log("Flat numbers in DB:", [...flatMap.keys()].sort().join(", "));

  // ── 2. Payments ────────────────────────────────────────────────────────────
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
      console.warn(`  ⚠ ${entry.flat_number} — not found in DB, skipping`);
      continue;
    }
    if (alreadyPaidIds.has(flat.id)) {
      console.log(`  · ${entry.flat_number} — already recorded, skipping`);
      continue;
    }
    toInsertPay.push({
      flat_id: flat.id,
      amount: flat.monthly_amount,
      month: MONTH,
      payment_mode: entry.payment_mode,
      collected_by: entry.collected_by,
      date: "2026-05-01",
    });
  }

  if (toInsertPay.length > 0) {
    const { error } = await supabase.from("payments").insert(toInsertPay);
    if (error) console.error("  ✗ Payment insert error:", error.message);
    else console.log(`  ✓ Inserted ${toInsertPay.length} new payments`);
  } else {
    console.log("  ✓ Nothing new to insert for payments");
  }

  // ── 3. Expenses ────────────────────────────────────────────────────────────
  console.log(`\n── Expenses (${MONTH}) ──`);

  const { data: existingExp } = await supabase
    .from("expenses")
    .select("date, amount, description")
    .gte("date", "2026-05-01")
    .lte("date", "2026-05-31");

  const expSet = new Set(
    (existingExp ?? []).map((e) => `${e.date}|${e.amount}|${e.description}`)
  );
  console.log(`Already in DB for May 2026: ${expSet.size} expenses`);

  const toInsertExp = EXPENSES.filter(
    (e) => !expSet.has(`${e.date}|${e.amount}|${e.description}`)
  );

  if (toInsertExp.length > 0) {
    const { error } = await supabase.from("expenses").insert(toInsertExp);
    if (error) console.error("  ✗ Expense insert error:", error.message);
    else {
      console.log(`  ✓ Inserted ${toInsertExp.length} new expenses:`);
      toInsertExp.forEach((e) =>
        console.log(`    - ${e.date}  ₹${e.amount.toLocaleString("en-IN")}  ${e.description}`)
      );
    }
  } else {
    console.log("  ✓ Nothing new to insert for expenses");
  }

  console.log("\n✅ Import complete!\n");
}

run();
