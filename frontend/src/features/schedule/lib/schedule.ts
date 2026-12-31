import type { ScheduledRelease } from '../api/schedule.service';

/** Off for now: the schedule is only for reading. Turns on the reminder, favourite and share buttons. */
export const HAS_RELEASE_ACTIONS: boolean = false;

const DAY_MS = 86_400_000;
const WEEKDAYS = ['Chủ nhật', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];

export type ReleaseFilter = 'all' | 'movie' | 'episode' | 'followed';

/** The day (YYYY-MM-DD) and the time (HH:MM) in Vietnam, wherever the viewer is. */
export function vietnamNow(now = Date.now()): { day: string; time: string } {
    const iso = new Date(now + 7 * 3_600_000).toISOString();
    return { day: iso.slice(0, 10), time: iso.slice(11, 16) };
}

export const addDays = (day: string, days: number) => new Date(Date.parse(day) + days * DAY_MS).toISOString().slice(0, 10);

export const daysFrom = (day: string, count: number) => Array.from({ length: count }, (_, i) => addDays(day, i));

/** "30/12" */
export const shortDate = (day: string) => `${day.slice(8)}/${day.slice(5, 7)}`;

/** "T4", "CN" */
export const weekdayInitials = (day: string) => {
    const weekday = new Date(day).getUTCDay();
    return weekday ? `T${weekday + 1}` : 'CN';
};

/** "Hôm nay", "Ngày mai", else "Thứ 6". */
export function dayName(day: string, today: string): string {
    if (day === today) return 'Hôm nay';
    if (day === addDays(today, 1)) return 'Ngày mai';
    return WEEKDAYS[new Date(day).getUTCDay()];
}

/** "Tháng 12, 2026 – Tháng 1, 2027"; one month when both days are in it. */
export function monthRange(from: string, to: string): string {
    const month = (day: string) => `Tháng ${Number(day.slice(5, 7))}, ${day.slice(0, 4)}`;
    return month(from) === month(to) ? month(from) : `${month(from)} – ${month(to)}`;
}

/** "Tập 5", "Tập 5-6"; "Phim mới" for a movie. */
export function releaseLabel({ kind, episode, lastEpisode }: ScheduledRelease): string {
    if (kind === 'movie') return 'Phim mới';
    return lastEpisode && lastEpisode !== episode ? `Tập ${episode}-${lastEpisode}` : `Tập ${episode}`;
}

/** "Mùa 2 · Tập 5"; "Phim mới · 2024" for a movie. */
export function releaseDetail(release: ScheduledRelease): string {
    if (release.kind === 'movie') return `Phim mới · ${release.date.slice(0, 4)}`;
    return [release.season ? `Mùa ${release.season}` : null, releaseLabel(release)].filter(Boolean).join(' · ');
}

/** Whether it is out. On the day itself that is only known when it has a time. */
export const isReleased = ({ date, time }: ScheduledRelease, now: { day: string; time: string }) =>
    date < now.day || (date === now.day && time !== null && time <= now.time);

export const releaseImage = ({ movie, backdropUrl, posterUrl }: ScheduledRelease) =>
    movie?.backdropUrl || backdropUrl || movie?.posterUrl || posterUrl;

export const filterReleases = (items: ScheduledRelease[], filter: ReleaseFilter) =>
    items.filter((item) => filter === 'all' || (filter === 'followed' ? item.isFollowed : item.kind === filter));
