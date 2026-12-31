const DAY_MS = 86_400_000;
/** Vietnam has no summer time. */
const OFFSET_MS = 7 * 3_600_000;

/** The day (YYYY-MM-DD) and the time (HH:MM) in Vietnam. */
export function vietnamTime(now: number): { day: string; time: string } {
  const iso = new Date(now + OFFSET_MS).toISOString();
  return { day: iso.slice(0, 10), time: iso.slice(11, 16) };
}

export const addDays = (day: string, days: number): string =>
  new Date(Date.parse(day) + days * DAY_MS).toISOString().slice(0, 10);

/** How many days [to] comes after [from]; NaN when one of them is no day. */
export const daysBetween = (from: string, to: string): number => (Date.parse(to) - Date.parse(from)) / DAY_MS;
