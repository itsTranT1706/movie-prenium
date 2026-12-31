'use client';

import { Bell, BellRing } from 'lucide-react';
import type { ScheduledRelease } from '../api/schedule.service';
import { useToggleReminder } from '../hooks/use-schedule';
import { HAS_RELEASE_ACTIONS, isReleased, releaseDetail, releaseLabel } from '../lib/schedule';
import { ReleaseImage } from './release-image';
import { ReleaseLink } from './release-link';

/** A release in the list of the schedule page. */
export function ReleaseRow({ release, now }: { release: ScheduledRelease; now: { day: string; time: string } }) {
    const reminder = useToggleReminder();
    const { kind, time, title, genres, isReminded } = release;
    const isOut = isReleased(release, now);
    const detail = [...(kind === 'episode' ? [releaseDetail(release)] : []), ...genres.slice(0, 3)].join(' · ');

    return (
        <li className="group flex items-center gap-3 md:gap-6 border-b border-white/10 py-4 md:py-5">
            <span className="flex w-14 md:w-20 shrink-0 flex-col items-center gap-2 md:gap-3 text-center text-sm md:text-lg font-bold text-white">
                {time ?? releaseLabel(release)}
                <span aria-hidden="true" className="h-5 md:h-7 w-px bg-white/25" />
            </span>
            <ReleaseLink release={release} className="flex min-w-0 flex-1 items-center gap-3 md:gap-5">
                <span className="relative block aspect-video w-24 md:w-44 shrink-0 overflow-hidden rounded-md bg-zinc-950 ring-1 ring-white/5">
                    <ReleaseImage release={release} width="w300" />
                </span>
                <span className="block min-w-0 flex-1">
                    <span className="block text-[10px] md:text-xs font-bold uppercase tracking-wider text-[#e50914]">{kind === 'movie' ? 'Phim mới' : 'Tập mới'}</span>
                    <span className="mt-0.5 block truncate text-sm md:text-lg font-bold text-white">{title}</span>
                    {detail && <span className="mt-0.5 block truncate text-xs md:text-sm text-zinc-400">{detail}</span>}
                </span>
            </ReleaseLink>
            <span className="hidden md:block shrink-0 text-sm text-zinc-400">{isOut ? 'Đã phát hành' : 'Sắp phát hành'}</span>
            {/* A movie comes out once; a show goes on. */}
            {HAS_RELEASE_ACTIONS && (isOut && kind === 'movie' ? <span className="w-10 shrink-0" /> : (
                <button
                    type="button"
                    onClick={() => reminder.mutate(release)}
                    disabled={reminder.isPending}
                    aria-pressed={isReminded}
                    aria-label={`Nhắc tôi khi ${title} phát hành`}
                    className={`w-10 h-10 shrink-0 rounded-full flex items-center justify-center transition-colors ${
                        isReminded ? 'bg-[#e50914] text-white hover:bg-[#f01b26]' : 'border border-white/20 text-zinc-300 hover:text-white hover:border-white'
                    }`}
                >
                    {isReminded ? <BellRing className="w-4 h-4" /> : <Bell className="w-4 h-4" />}
                </button>
            ))}
        </li>
    );
}
