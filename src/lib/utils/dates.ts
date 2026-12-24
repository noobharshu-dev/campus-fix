/** Formats an elapsed day count into a readable badge label. */
export function formatDaysOpen(daysOpen: number, isClosed: boolean): string {
  const safeDays = Math.max(0, daysOpen);
  if (isClosed) {
    if (safeDays === 0) return "Closed same day";
    return safeDays === 1 ? "Closed in 1 day" : `Closed in ${safeDays} days`;
  }
  if (safeDays === 0) return "Opened today";
  if (safeDays === 1) return "Open 1 day";
  if (safeDays >= 7) return `Open ${safeDays} days, overdue`;
  return `Open ${safeDays} days`;
}

/** Formats an ISO UTC timestamp in the viewer's local time zone. */
export function formatLocalDate(isoDate: string): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) {
    return "";
  }
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(parsed);
}
