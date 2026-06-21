const MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

export function formatRupees(amount: number): string {
  const n = Math.round(Math.abs(amount));
  const s = n.toString();
  // Indian grouping: last 3 digits, then pairs
  const formatted =
    s.length <= 3
      ? s
      : s.slice(0, s.length - 3).replace(/\B(?=(\d{2})+(?!\d))/g, ",") +
        "," +
        s.slice(-3);
  return `${amount < 0 ? "-" : ""}₹${formatted}`;
}

export function getCurrentMonth(): string {
  const now = new Date();
  return `${MONTHS[now.getMonth()]} ${now.getFullYear()}`;
}

export function getMonthRange(startMonth: string, endMonth: string): string[] {
  const [startMon, startYear] = startMonth.split(" ");
  const [endMon, endYear] = endMonth.split(" ");
  const start = new Date(
    parseInt(startYear),
    MONTHS.indexOf(startMon),
    1
  );
  const end = new Date(parseInt(endYear), MONTHS.indexOf(endMon), 1);
  const result: string[] = [];
  const cursor = new Date(start);
  while (cursor <= end) {
    result.push(`${MONTHS[cursor.getMonth()]} ${cursor.getFullYear()}`);
    cursor.setMonth(cursor.getMonth() + 1);
  }
  return result;
}

function localIso(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function getFirstDayOfMonth(month: string): string {
  const [mon, year] = month.split(" ");
  return localIso(new Date(parseInt(year), MONTHS.indexOf(mon), 1));
}

export function getLastDayOfMonth(month: string): string {
  const [mon, year] = month.split(" ");
  return localIso(new Date(parseInt(year), MONTHS.indexOf(mon) + 1, 0));
}

export function getPreviousMonth(month: string): string {
  const [mon, year] = month.split(" ");
  const idx = MONTHS.indexOf(mon);
  if (idx === 0) return `${MONTHS[11]} ${parseInt(year) - 1}`;
  return `${MONTHS[idx - 1]} ${year}`;
}

/** "2026-04-15" → "Apr 2026" — the month a transaction is recognised in. */
export function dateToMonth(dateStr: string): string {
  const [year, m] = dateStr.split("-");
  return `${MONTHS[parseInt(m) - 1]} ${year}`;
}

export function addMonths(month: string, n: number): string {
  const [mon, year] = month.split(" ");
  const date = new Date(parseInt(year), MONTHS.indexOf(mon) + n, 1);
  return `${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
}

export function getInitials(name: string): string {
  return name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

export function getMonthRangeLabel(months: string[]): string {
  if (months.length === 0) return "";
  if (months.length === 1) return months[0].split(" ")[0];
  return `${months[0].split(" ")[0]}–${months[months.length - 1].split(" ")[0]}`;
}
