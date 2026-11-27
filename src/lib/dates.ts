/** Local calendar date as YYYY-MM-DD, so comparisons ignore time of day. */
export function toDateKey(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

/** A vacancy accepts applications up to and including its deadline date. */
export function isAcceptingApplications(deadline: string, now: Date = new Date()): boolean {
  return deadline >= toDateKey(now);
}

export function formatDeadline(deadline: string): string {
  const [year, month, day] = deadline.split('-').map(Number);
  return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }).format(
    new Date(year, month - 1, day),
  );
}

/** Formats an optional date, showing a neutral label until the date is confirmed. */
export function formatOptionalDate(deadline: string | null): string {
  return deadline ? formatDeadline(deadline) : 'To be announced';
}
 