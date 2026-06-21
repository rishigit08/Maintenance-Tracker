export interface Flat {
  id: string;
  flat_number: string;
  owner_name: string;
  monthly_amount: number;
  is_active: boolean;
}

export interface Payment {
  id: string;
  flat_id: string;
  amount: number;
  month: string; // "MMM YYYY"
  payment_mode: "upi" | "cash";
  collected_by: "supervisor" | "treasurer";
  date: string;
  notes?: string | null;
}

export interface Expense {
  id: string;
  amount: number;
  category: string;
  expense_type: "fixed" | "variable";
  paid_by: "treasurer" | "supervisor";
  payment_mode: "upi" | "cash";
  date: string;
  description: string;
}

export interface BalanceLog {
  id: string;
  month: string; // "MMM YYYY"
  opening_balance: number;
  total_income: number;
  total_expenses: number;
  closing_balance: number;
  online_amount: number;
  cash_amount: number;
  /** Fixed reconciliation offsets — the gap between the physical balance sheet
   *  and the ledger at the moment of reconciliation. New transactions add on
   *  top of the reconciled figure (see lib/balance.ts). */
  adjust_cash?: number | null;
  adjust_online?: number | null;
}

export interface MiscIncome {
  id: string;
  amount: number;
  description: string;
  payment_mode: "upi" | "cash";
  date: string;
  month: string;
}
