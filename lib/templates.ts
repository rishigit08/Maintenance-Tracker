import AsyncStorage from "@react-native-async-storage/async-storage";

const SUPERVISOR_KEY = "@template_supervisor_v2"; // bumped – new line-item vars
const BALANCE_KEY = "@template_balance_v3"; // bumped – expense_lines variable

export const DEFAULT_SUPERVISOR_TEMPLATE = `आमदनी:
{opening_online}
{supervisor_income_lines}
= {supervisor_income_total}

खर्चा:
{supervisor_expense_lines}

={supervisor_expense_total}


बैलेंस:
{closing_online} ({today})`;

export const DEFAULT_BALANCE_TEMPLATE = `🗓️ {month} – Monthly Balance Sheet

💰 Income
Opening Balance: {opening_balance}
Maintenance Collected: {total_income}
✅ Total Funds Available: {total_funds}

💸 Expenses
{expense_lines}

🔻 Total Expenses: {total_expenses}

📊 Closing Balance (carried forward): {closing_balance}`;

export async function getSupervisorTemplate(): Promise<string> {
  try {
    const v = await AsyncStorage.getItem(SUPERVISOR_KEY);
    return v ?? DEFAULT_SUPERVISOR_TEMPLATE;
  } catch {
    return DEFAULT_SUPERVISOR_TEMPLATE;
  }
}

export async function getBalanceTemplate(): Promise<string> {
  try {
    const v = await AsyncStorage.getItem(BALANCE_KEY);
    return v ?? DEFAULT_BALANCE_TEMPLATE;
  } catch {
    return DEFAULT_BALANCE_TEMPLATE;
  }
}

export async function saveSupervisorTemplate(template: string): Promise<void> {
  await AsyncStorage.setItem(SUPERVISOR_KEY, template);
}

export async function saveBalanceTemplate(template: string): Promise<void> {
  await AsyncStorage.setItem(BALANCE_KEY, template);
}

export interface TemplateVars {
  // General
  month: string;
  today: string;

  // Totals (formatted with ₹)
  total_income: string;
  total_expenses: string;
  opening_balance: string;
  closing_balance: string;
  total_funds: string;          // opening_balance + total_income
  online_amount: string;
  cash_amount: string;
  paid_flats: string;
  pending_flats: string;

  // Balance sheet expense lines
  expense_lines: string;              // "description: ₹amount" per expense

  // Supervisor-specific (plain numbers, no ₹)
  opening_online: string;             // prev month's online_amount
  supervisor_income_lines: string;    // "+ amount (flat_number)" per supervisor payment
  supervisor_income_total: string;    // opening_online + sum of supervisor payments
  supervisor_expense_lines: string;   // "description: amount" per supervisor expense
  supervisor_expense_total: string;   // sum of supervisor expenses
  closing_online: string;             // current online_amount (plain number)
}

export function fillTemplate(template: string, vars: TemplateVars): string {
  return Object.entries(vars).reduce(
    // Use a replacer function so $ characters in values are treated literally
    (t, [key, val]) => t.replace(new RegExp(`\\{${key}\\}`, "g"), () => val),
    template
  );
}
