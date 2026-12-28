export const DAY_MS = 86_400_000;
/** Vietnam is UTC+7 all year. */
const VN_OFFSET_MS = 7 * 3_600_000;

/** Start (epoch ms) of the Vietnam day containing [at]. */
export function startOfVnDay(at: number): number {
  return Math.floor((at + VN_OFFSET_MS) / DAY_MS) * DAY_MS - VN_OFFSET_MS;
}

/** The Vietnam day containing [at], as YYYY-MM-DD. */
export const vnDate = (at: number) => new Date(at + VN_OFFSET_MS).toISOString().slice(0, 10);

/** Start (epoch ms) of the Vietnam day written as YYYY-MM-DD. */
export const parseVnDate = (date: string) => Date.parse(`${date}T00:00:00Z`) - VN_OFFSET_MS;
