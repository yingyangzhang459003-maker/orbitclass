export const DEFAULT_TIMEZONE = process.env.ORBITCLASS_TIMEZONE || "America/New_York";

export const COMMON_TIMEZONES = [
  "America/New_York",
  "America/Chicago",
  "America/Denver",
  "America/Los_Angeles",
  "America/Toronto",
  "America/Vancouver",
  "Europe/London",
  "Australia/Sydney",
  "Australia/Melbourne",
  "Pacific/Auckland",
  "Asia/Singapore",
  "UTC",
] as const;

export function isValidTimezone(tz: string): boolean {
  try {
    Intl.DateTimeFormat("en-US", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

export function normalizeTimezone(tz?: string | null): string {
  if (tz && isValidTimezone(tz)) return tz;
  return isValidTimezone(DEFAULT_TIMEZONE) ? DEFAULT_TIMEZONE : "UTC";
}

export function serviceDateInTimezone(tz?: string | null, date = new Date()): string {
  const safeTz = normalizeTimezone(tz);
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: safeTz,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const y = parts.find((p) => p.type === "year")?.value ?? "2026";
  const m = parts.find((p) => p.type === "month")?.value ?? "12";
  const d = parts.find((p) => p.type === "day")?.value ?? "18";
  return `${y}-${m}-${d}`;
}

export function formatDisplayDate(serviceDate: string, tz?: string | null): string {
  const safeTz = normalizeTimezone(tz);
  const parsed = new Date(`${serviceDate}T12:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return serviceDate;
  return new Intl.DateTimeFormat("en-US", {
    timeZone: safeTz,
    weekday: "short",
    month: "short",
    day: "numeric",
  }).format(parsed);
}

export function dayOfWeekFromDate(serviceDate: string): number {
  const parsed = new Date(`${serviceDate}T12:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return 1;
  const dow = parsed.getUTCDay(); // 0=Sun..6=Sat
  return dow === 0 ? 7 : dow;
}
