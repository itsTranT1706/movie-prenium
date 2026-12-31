'use client';

import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { TabSwitcher, type TabItem } from '@/shared/components/ui/tab-switcher';
import { useSchedule } from '../hooks/use-schedule';
import { addDays, dayName, daysFrom, filterReleases, monthRange, shortDate, vietnamNow, weekdayInitials, type ReleaseFilter } from '../lib/schedule';
import { ReleaseRow } from './release-row';

const WEEK = 7;
/** The server knows about two months ahead and keeps the week before. */
const MAX_WEEKS_AHEAD = 7;

const FILTERS: TabItem<ReleaseFilter>[] = [
    { value: 'all', label: 'Tất cả' },
    { value: 'movie', label: 'Phim mới' },
    { value: 'episode', label: 'Tập mới' },
    { value: 'followed', label: 'Đang theo dõi' },
];

const ARROW = 'w-10 h-10 rounded-full border border-white/20 text-zinc-300 flex items-center justify-center transition-colors enabled:hover:text-white enabled:hover:border-white disabled:opacity-30';

export function SchedulePageClient() {
    const [now] = useState(() => vietnamNow());
    const [week, setWeek] = useState(0);
    const [day, setDay] = useState(now.day);
    const [filter, setFilter] = useState<ReleaseFilter>('all');

    const days = daysFrom(addDays(now.day, week * WEEK), WEEK);
    const { data, isPending, isError, isPlaceholderData, refetch } = useSchedule(days[0], days[WEEK - 1]);
    const items = filterReleases(data?.items ?? [], filter);
    const releases = items.filter((item) => item.date === day);
    const isLoading = isPending || isPlaceholderData;

    const goTo = (next: number) => {
        setWeek(next);
        setDay(addDays(now.day, next * WEEK));
    };

    return (
        <main className="min-h-screen bg-[#0a0a0a] px-4 md:px-12 pt-8 lg:pt-28 pb-32">
            <div className="mx-auto max-w-6xl">
                <p className="text-xs md:text-sm font-bold uppercase tracking-widest text-[#e50914]">Lịch chiếu</p>
                <h1 className="mt-2 text-2xl md:text-4xl font-black text-white">Những câu chuyện mới, mỗi ngày.</h1>

                <div className="mt-8 flex items-center justify-between gap-4">
                    <h2 className="text-base md:text-xl font-bold text-white">{monthRange(days[0], days[WEEK - 1])}</h2>
                    <div className="flex gap-2">
                        <button type="button" onClick={() => goTo(week - 1)} disabled={week <= -1} className={ARROW} aria-label="Tuần trước"><ChevronLeft className="w-5 h-5" /></button>
                        <button type="button" onClick={() => goTo(week + 1)} disabled={week >= MAX_WEEKS_AHEAD} className={ARROW} aria-label="Tuần sau"><ChevronRight className="w-5 h-5" /></button>
                    </div>
                </div>

                <div className="mt-4 grid grid-cols-7 gap-1 md:gap-3" role="group" aria-label="Chọn ngày">
                    {days.map((d) => {
                        const isPicked = d === day;
                        const hasReleases = !isLoading && items.some((item) => item.date === d);
                        return (
                            <button
                                key={d}
                                type="button"
                                onClick={() => setDay(d)}
                                aria-pressed={isPicked}
                                aria-label={`${dayName(d, now.day)}, ${shortDate(d)}${hasReleases ? ', có lịch phát hành' : ''}`}
                                className={`flex flex-col items-center rounded-md py-2.5 md:py-3 transition-colors ${isPicked ? 'bg-[#e50914] text-white' : 'text-zinc-400 hover:bg-white/5 hover:text-white'}`}
                            >
                                <span className="text-[11px] md:text-xs font-semibold">{weekdayInitials(d)}</span>
                                <span className="mt-1 text-lg md:text-2xl font-black">{Number(d.slice(8))}</span>
                                <span className={`mt-1.5 h-1.5 w-1.5 rounded-full ${hasReleases ? (isPicked ? 'bg-white' : 'bg-[#e50914]') : 'bg-transparent'}`} />
                            </button>
                        );
                    })}
                </div>

                <div className="mt-6 overflow-x-auto scrollbar-hide">
                    <TabSwitcher tabs={FILTERS} value={filter} onChange={setFilter} />
                </div>

                <div className="mt-8 flex items-baseline justify-between gap-4 border-b border-white/10 pb-4">
                    <h2 className="text-lg md:text-2xl font-extrabold text-white">{dayName(day, now.day)}, {shortDate(day)}</h2>
                    {!isLoading && !isError && <span className="text-xs md:text-sm text-zinc-400">{releases.length} lịch phát hành</span>}
                </div>

                {isError ? (
                    <div className="py-20 text-center text-sm text-zinc-400">
                        <p>Không tải được lịch chiếu.</p>
                        <button type="button" onClick={() => refetch()} className="mt-4 rounded-md bg-white/10 px-5 py-2 font-bold text-white hover:bg-white/20 transition-colors">Thử lại</button>
                    </div>
                ) : isLoading ? (
                    <div className="space-y-5 py-5" aria-busy="true">
                        {[0, 1, 2].map((i) => <div key={i} className="h-20 md:h-24 rounded-md bg-white/5 animate-pulse" />)}
                    </div>
                ) : releases.length ? (
                    <ul>{releases.map((release) => <ReleaseRow key={release.id} release={release} now={now} />)}</ul>
                ) : (
                    <p className="py-20 text-center text-sm text-zinc-400">
                        {filter === 'followed' ? 'Không có phim bạn theo dõi phát hành ngày này.' : 'Không có lịch phát hành ngày này.'}
                    </p>
                )}
            </div>
        </main>
    );
}
