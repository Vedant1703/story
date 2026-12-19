// "2026-11" (a project's period in content) -> "Nov 2026". UTC-free: no Date parsing, so the
// output is the same on the server and in every timezone.
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function formatPeriod(period: string): string {
  const match = /^(\d{4})-(\d{2})$/.exec(period);
  const month = match ? MONTHS[Number(match[2]) - 1] : undefined;
  if (!match || !month) throw new Error(`period "${period}" must look like 2026-11`);
  return `${month} ${match[1]}`;
}
