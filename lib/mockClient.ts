/**
 * Offline mock Supabase client — used ONLY when EXPO_PUBLIC_USE_MOCK_DATA === "1".
 * Lets the app render with realistic sample data when the real Supabase backend
 * is unreachable (e.g. in a no-network preview sandbox). Default OFF: production
 * APK builds never touch this unless the flag is explicitly set.
 *
 * Data sourced from: June'26 - Balance Sheet.csv
 */

type Row = Record<string, any>;

const MONTHS = ["Jan 2026", "Feb 2026", "Mar 2026", "Apr 2026", "May 2026", "Jun 2026"];
const MONTH_NUM: Record<string, string> = {
  Jan: "01", Feb: "02", Mar: "03", Apr: "04", May: "05", Jun: "06",
  Jul: "07", Aug: "08", Sep: "09", Oct: "10", Nov: "11", Dec: "12",
};

function dateForMonth(month: string, day = "05"): string {
  const [mon, year] = month.split(" ");
  return `${year}-${MONTH_NUM[mon]}-${day}`;
}

// ── Flats (26 real flats from June'26 balance sheet) ──────────────────────────
// Columns: flat_number, owner_name, monthly_amount
const FLAT_DEFS: [string, string, number][] = [
  ["AR2-103", "Shri. Promod Upmanyu",   2500],
  ["AR2-603", "Resident",               2500], // name not listed in sheet
  ["AR3-101", "Shri. D K Upmanyu",      2500],
  ["AR3-102", "Shri. Pankaj Singh",     2500],
  ["AR3-103", "Shri. Dalela",           2500],
  ["AR3-104", "Smt. Geeta Upmanyu",     2500],
  ["AR3-201", "Smt. Ranjana Chitale",   2500],
  ["AR3-202", "Shri. Keshav Singh",     2500],
  ["AR3-203", "Shri. Umesh Sharma",     2500],
  ["AR3-204", "Smt. Samit Tiwari",      2500],
  ["AR3-301", "Shri. Prashant Kashyap", 2500],
  ["AR3-302", "Shri. A K Verma",        2500],
  ["AR3-303", "Shri. Amit Sharma",      2500],
  ["AR3-304", "Shri. Raghav Agarwal",   2500],
  ["AR3-401", "Shri. Tripathi",         2500],
  ["AR3-402", "Shri. Tehanguri",        2500],
  ["AR3-403", "Shri. Rishi Verma",      2500],
  ["AR3-404", "Shri. Rajesh Tiwari",    2500],
  ["AR3-501", "Smt. Prabha Mishra",     2500],
  ["AR3-502", "Shri. Susan",            2500],
  ["AR3-503", "Smt. Renu Diwan",        2500],
  ["AR3-504", "Shri. Abhay Mishra",     2500],
  ["AR3-601", "Smt. Kalpana Shivhare",  2500],
  ["AR3-602", "Smt. Bhavana Mahale",    2500],
  ["AR3-603", "Shri. Pal",              2500],
  ["AR3-604", "Shri. Malpani",          2500],
];

const flats: Row[] = FLAT_DEFS.map(([flat_number, owner_name, monthly_amount], i) => ({
  id: `flat-${i + 1}`,
  flat_number,
  owner_name,
  monthly_amount,
  is_active: true,
}));

// Helper to look up flat id by flat_number
const flatId = (fn: string) => flats.find((f) => f.flat_number === fn)?.id ?? "";

// ── Payment history ────────────────────────────────────────────────────────────
// For each flat, "historicPaid" = number of months paid from Jan 2026 UP TO AND
// INCLUDING May 2026 (max 5).  June payments are added explicitly below with the
// correct mode from the sheet.
//
// Sources for historicPaid:
//   AR3-202  → 0  (overdue Since Oct 2024 — never paid in 2026)
//   AR2-603  → 0  (overdue Since Jan 2026)
//   AR3-301  → 3  (sheet: due Apr+May+Jun → paid Jan+Feb+Mar)
//   AR3-504  → 4  (sheet: due May+Jun     → paid Jan–Apr)
//   AR3-602  → 3  (sheet: due Apr+May+Jun → paid Jan+Feb+Mar)
//   AR3-304  → 3  (blank status, conservative estimate)
//   AR3-502  → 2  (blank status)
//   AR3-601  → 1  (blank status)
//   AR3-203, AR3-303, AR3-402 → 5  (paid May per May-2026 script, due in Jun)
//   AR3-604  → 5  (due only in Jun)
//   All June-paid flats → 5  (Jan–May, then June added explicitly)

type FlatHistory = { flat_number: string; historicPaid: number; mode: "upi" | "cash" };

const HISTORY: FlatHistory[] = [
  { flat_number: "AR2-103", historicPaid: 5, mode: "cash" },
  { flat_number: "AR2-603", historicPaid: 0, mode: "cash" },
  { flat_number: "AR3-101", historicPaid: 5, mode: "cash" },
  { flat_number: "AR3-102", historicPaid: 5, mode: "upi"  }, // Ingle Ji
  { flat_number: "AR3-103", historicPaid: 5, mode: "upi"  }, // Ingle Ji
  { flat_number: "AR3-104", historicPaid: 5, mode: "cash" },
  { flat_number: "AR3-201", historicPaid: 5, mode: "cash" },
  { flat_number: "AR3-202", historicPaid: 0, mode: "cash" }, // overdue since Oct 24
  { flat_number: "AR3-203", historicPaid: 5, mode: "upi"  }, // due only in Jun
  { flat_number: "AR3-204", historicPaid: 5, mode: "upi"  }, // Ingle Ji
  { flat_number: "AR3-301", historicPaid: 3, mode: "cash" }, // due Apr–Jun
  { flat_number: "AR3-302", historicPaid: 5, mode: "upi"  }, // Ingle Ji
  { flat_number: "AR3-303", historicPaid: 5, mode: "upi"  }, // due only in Jun
  { flat_number: "AR3-304", historicPaid: 3, mode: "cash" }, // blank status
  { flat_number: "AR3-401", historicPaid: 5, mode: "upi"  }, // Ingle Ji
  { flat_number: "AR3-402", historicPaid: 5, mode: "upi"  }, // due only in Jun
  { flat_number: "AR3-403", historicPaid: 5, mode: "upi"  }, // Ingle Ji
  { flat_number: "AR3-404", historicPaid: 5, mode: "upi"  }, // Ingle Ji
  { flat_number: "AR3-501", historicPaid: 5, mode: "upi"  }, // Ingle Ji
  { flat_number: "AR3-502", historicPaid: 2, mode: "cash" }, // blank status
  { flat_number: "AR3-503", historicPaid: 5, mode: "upi"  }, // Ingle Ji
  { flat_number: "AR3-504", historicPaid: 4, mode: "cash" }, // due May+Jun
  { flat_number: "AR3-601", historicPaid: 1, mode: "cash" }, // blank status
  { flat_number: "AR3-602", historicPaid: 3, mode: "cash" }, // due Apr–Jun
  { flat_number: "AR3-603", historicPaid: 5, mode: "cash" },
  { flat_number: "AR3-604", historicPaid: 5, mode: "cash" }, // due only in Jun
];

// ── June 2026 paid flats (14) — mode from balance sheet ───────────────────────
// Cash: AR2-103, AR3-101, AR3-104, AR3-201, AR3-603
// Ingle Ji (→ upi): all others in the paid list
const JUNE_PAID: { flat_number: string; mode: "upi" | "cash" }[] = [
  { flat_number: "AR2-103", mode: "cash" },
  { flat_number: "AR3-101", mode: "cash" },
  { flat_number: "AR3-102", mode: "upi"  },
  { flat_number: "AR3-103", mode: "upi"  },
  { flat_number: "AR3-104", mode: "cash" },
  { flat_number: "AR3-201", mode: "cash" },
  { flat_number: "AR3-204", mode: "upi"  },
  { flat_number: "AR3-302", mode: "upi"  },
  { flat_number: "AR3-401", mode: "upi"  },
  { flat_number: "AR3-403", mode: "upi"  },
  { flat_number: "AR3-404", mode: "upi"  },
  { flat_number: "AR3-501", mode: "upi"  },
  { flat_number: "AR3-503", mode: "upi"  },
  { flat_number: "AR3-603", mode: "cash" },
];

const payments: Row[] = [];
let payIdx = 0;

// Jan–May historical payments
HISTORY.forEach(({ flat_number, historicPaid, mode }) => {
  const fid = flatId(flat_number);
  const flat = flats.find((f) => f.flat_number === flat_number)!;
  for (let m = 0; m < historicPaid; m++) {
    const month = MONTHS[m]; // MONTHS[0]=Jan ... MONTHS[4]=May
    payments.push({
      id: `pay-${++payIdx}`,
      flat_id: fid,
      amount: flat.monthly_amount,
      month,
      payment_mode: mode,
      collected_by: "supervisor",
      date: dateForMonth(month),
      notes: null,
    });
  }
});

// June 2026 payments (14 paid flats)
JUNE_PAID.forEach(({ flat_number, mode }) => {
  const fid = flatId(flat_number);
  const flat = flats.find((f) => f.flat_number === flat_number)!;
  payments.push({
    id: `pay-${++payIdx}`,
    flat_id: fid,
    amount: flat.monthly_amount,
    month: "Jun 2026",
    payment_mode: mode,
    collected_by: "supervisor",
    date: "2026-06-09",
    notes: null,
  });
});

// ── Expenses (May + June from balance sheets) ────────────────────────────────
const expenses: Row[] = [
  // May 2026 expenses (from May import script)
  { id: "exp-1",  amount: 4800,  category: "water",        expense_type: "variable", paid_by: "supervisor", payment_mode: "upi",  date: "2026-05-01", description: "12 Water Tankers" },
  { id: "exp-2",  amount: 6000,  category: "housekeeping", expense_type: "fixed",    paid_by: "supervisor", payment_mode: "upi",  date: "2026-05-02", description: "Housekeeping" },
  { id: "exp-3",  amount: 24000, category: "security",     expense_type: "fixed",    paid_by: "supervisor", payment_mode: "upi",  date: "2026-05-03", description: "Security Salary" },
  { id: "exp-4",  amount: 2000,  category: "cleaning",     expense_type: "variable", paid_by: "supervisor", payment_mode: "cash", date: "2026-05-04", description: "AR3 premises cleaning" },
  { id: "exp-5",  amount: 1250,  category: "cleaning",     expense_type: "variable", paid_by: "supervisor", payment_mode: "cash", date: "2026-05-05", description: "Common Garden Cleaning" },
  { id: "exp-6",  amount: 2255,  category: "electricity",  expense_type: "fixed",    paid_by: "supervisor", payment_mode: "upi",  date: "2026-05-06", description: "Building EB bill" },
  { id: "exp-7",  amount: 4203,  category: "electricity",  expense_type: "fixed",    paid_by: "supervisor", payment_mode: "upi",  date: "2026-05-07", description: "Sumpwell EB bill" },
  { id: "exp-8",  amount: 3500,  category: "maintenance",  expense_type: "variable", paid_by: "supervisor", payment_mode: "upi",  date: "2026-05-08", description: "Water pipe repair" },
  { id: "exp-9",  amount: 5000,  category: "salary",       expense_type: "fixed",    paid_by: "supervisor", payment_mode: "upi",  date: "2026-05-09", description: "Ingle Ji salary" },
  // Missed May expense noted in June sheet
  { id: "exp-10", amount: 3351,  category: "maintenance",  expense_type: "variable", paid_by: "supervisor", payment_mode: "cash", date: "2026-05-31", description: "AR-1 Sumpwell Bill + Pipeline" },
  // June 2026 — Total Expenses: Rs.0 per sheet (no entries yet)
];

// ── Misc income ──────────────────────────────────────────────────────────────
const custom_income: Row[] = [];

// ── Balance log ───────────────────────────────────────────────────────────────
// June'26 sheet:
//   Carry Over: ₹8,223  |  Collection: ₹35,000  |  Expenses: ₹0
//   Online Balance: ₹0  |  Cash: ₹29,564  |  Ingle Ji: ₹16,010
//   Current Total: ₹45,574
const balance_log: Row[] = [
  {
    id: "bal-may",
    month: "May 2026",
    opening_balance: 8223,
    total_income: 42500,   // 17 flats × 2500
    total_expenses: 56359, // sum of May expenses
    closing_balance: 8223, // carry-over into June
    online_amount: 0,
    cash_amount: 8223,
  },
  {
    id: "bal-jun",
    month: "Jun 2026",
    opening_balance: 8223,
    total_income: 35000,   // 14 flats × 2500
    total_expenses: 0,     // per sheet
    closing_balance: 45574,
    online_amount: 0,
    cash_amount: 45574,    // cash + Ingle Ji combined
  },
];

const TABLES: Record<string, Row[]> = { flats, payments, expenses, custom_income, balance_log };

// ── Chainable query builder ───────────────────────────────────────────────────

type Op = "select" | "insert" | "update" | "delete";

class MockQuery implements PromiseLike<{ data: any; error: any }> {
  private table: string;
  private op: Op = "select";
  private filters: ((r: Row) => boolean)[] = [];
  private orderCol: string | null = null;
  private orderAsc = true;
  private wantSingle = false;
  private wantMaybeSingle = false;
  private selectStr = "*";
  private insertRows: Row[] = [];
  private patch: Row = {};

  constructor(table: string) {
    this.table = table;
  }

  select(str = "*") {
    this.selectStr = str;
    if (this.op !== "insert") this.op = "select";
    return this;
  }
  eq(col: string, val: any) {
    this.filters.push((r) => r[col] === val);
    return this;
  }
  gte(col: string, val: any) {
    this.filters.push((r) => r[col] >= val);
    return this;
  }
  lte(col: string, val: any) {
    this.filters.push((r) => r[col] <= val);
    return this;
  }
  order(col: string, opts?: { ascending?: boolean }) {
    this.orderCol = col;
    this.orderAsc = opts?.ascending !== false;
    return this;
  }
  single() {
    this.wantSingle = true;
    return this;
  }
  maybeSingle() {
    this.wantMaybeSingle = true;
    return this;
  }
  insert(rows: Row | Row[]) {
    this.op = "insert";
    this.insertRows = Array.isArray(rows) ? rows : [rows];
    return this;
  }
  update(patch: Row) {
    this.op = "update";
    this.patch = patch;
    return this;
  }
  delete() {
    this.op = "delete";
    return this;
  }

  private match(): Row[] {
    const rows = TABLES[this.table] ?? [];
    return rows.filter((r) => this.filters.every((f) => f(r)));
  }

  private attachJoins(rows: Row[]): Row[] {
    // Support payments.select("*, flat:flats(flat_number, owner_name)")
    if (this.table === "payments" && this.selectStr.includes("flats(")) {
      return rows.map((r) => {
        const f = flats.find((x) => x.id === r.flat_id);
        return { ...r, flat: f ? { flat_number: f.flat_number, owner_name: f.owner_name } : null };
      });
    }
    return rows;
  }

  private exec(): { data: any; error: any } {
    const rows = TABLES[this.table] ?? [];

    if (this.op === "insert") {
      const inserted = this.insertRows.map((r, i) => ({
        id: r.id ?? `${this.table}-mock-${Date.now()}-${i}`,
        ...r,
      }));
      rows.push(...inserted);
      return { data: inserted, error: null };
    }

    if (this.op === "delete") {
      const matched = this.match();
      TABLES[this.table] = rows.filter((r) => !matched.includes(r));
      return { data: matched, error: null };
    }

    if (this.op === "update") {
      const matched = this.match();
      matched.forEach((r) => Object.assign(r, this.patch));
      return { data: matched, error: null };
    }

    // select
    let result = this.attachJoins(this.match());
    if (this.orderCol) {
      const col = this.orderCol;
      result = [...result].sort((a, b) => {
        if (a[col] < b[col]) return this.orderAsc ? -1 : 1;
        if (a[col] > b[col]) return this.orderAsc ? 1 : -1;
        return 0;
      });
    }
    if (this.wantSingle || this.wantMaybeSingle) {
      return { data: result[0] ?? null, error: null };
    }
    return { data: result, error: null };
  }

  then<TResult1 = { data: any; error: any }, TResult2 = never>(
    onfulfilled?: ((value: { data: any; error: any }) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | null
  ): PromiseLike<TResult1 | TResult2> {
    return Promise.resolve(this.exec()).then(onfulfilled, onrejected);
  }
}

export const mockSupabase = {
  from(table: string) {
    return new MockQuery(table);
  },
  auth: {
    getSession: async () => ({ data: { session: null }, error: null }),
    onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
  },
};
