// Calendar dates as the saves keep them ('2026-11-02'): from a Date (the device's local day) or
// from a day count since 1970-01-01, worked out without Date (H. Hinnant's civil algorithms) for
// the parts of sim/ that keep off it.

/** `n` as two digits, '07'. */
export const two = (n: number): string => String(n).padStart(2, '0');

/** A date as 'YYYY-MM-DD'; `m` counts from 1. */
export function ymd(y: number, m: number, d: number): string {
  return `${String(y).padStart(4, '0')}-${two(m)}-${two(d)}`;
}

/** The local calendar date of `at`. */
export function dateOf(at: Date): string {
  return ymd(at.getFullYear(), at.getMonth() + 1, at.getDate());
}

/** Days since 1970-01-01 of a civil date (Howard Hinnant's days_from_civil), so no Date is needed. */
export function civilDays(y: number, m: number, d: number): number {
  const yy = m <= 2 ? y - 1 : y;
  const era = Math.floor(yy / 400);
  const yoe = yy - era * 400;
  const doy = Math.floor((153 * (m + (m > 2 ? -3 : 9)) + 2) / 5) + d - 1;
  const doe = yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy;
  return era * 146097 + doe - 719468;
}

/** The civil date `days` after 1970-01-01, as 'YYYY-MM-DD' (civil_from_days). */
export function civilDate(days: number): string {
  const z = days + 719468;
  const era = Math.floor(z / 146097);
  const doe = z - era * 146097;
  const yoe = Math.floor((doe - Math.floor(doe / 1460) + Math.floor(doe / 36524) - Math.floor(doe / 146096)) / 365);
  const doy = doe - (365 * yoe + Math.floor(yoe / 4) - Math.floor(yoe / 100));
  const mp = Math.floor((5 * doy + 2) / 153);
  const d = doy - Math.floor((153 * mp + 2) / 5) + 1;
  const m = mp < 10 ? mp + 3 : mp - 9;
  return ymd(yoe + era * 400 + (m <= 2 ? 1 : 0), m, d);
}
