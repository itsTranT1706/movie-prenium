'use client';

import { Bell, BellRing, Bookmark, Clock, Share2 } from 'lucide-react';
import { toast } from 'sonner';
import { getWatchUrlId } from '@/shared/lib/utils/movie-url';
import type { ScheduledRelease } from '../api/schedule.service';
import { useToggleFavorite, useToggleReminder } from '../hooks/use-schedule';
import { HAS_RELEASE_ACTIONS, releaseDetail, releaseLabel } from '../lib/schedule';
import { ReleaseImage } from './release-image';
import { ReleaseLink } from './release-link';

const ACTION = 'w-8 h-8 rounded-full bg-black/60 hover:bg-black/80 text-white flex items-center justify-center transition-colors';

async function share({ title, movie }: ScheduledRelease) {
    const url = `${window.location.origin}${movie ? `/movies/${getWatchUrlId(movie)}` : '/lich-chieu'}`;
    try {
        if (navigator.share) return await navigator.share({ title, url });
        await navigator.clipboard.writeText(url);
        toast.success('Đã sao chép liên kết');
    } catch (error) {
        // Closing the share sheet is not a failure.
        if ((error as Error).name !== 'AbortError') toast.error('Không chia sẻ được liên kết');
    }
}

/** A release in the row on the home page. */
export function ReleaseCard({ release }: { release: ScheduledRelease }) {
    const reminder = useToggleReminder();
    const favorite = useToggleFavorite();
    const { movie, time, isReminded } = release;

    return (
        <article className="group relative">
            <ReleaseLink release={release} className="block">
                <div className="relative aspect-video overflow-hidden rounded-md bg-zinc-950 ring-1 ring-white/5">
                    <ReleaseImage release={release} width="w780" />
                    <div className="absolute inset-0 bg-black/30" />
                    <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 flex items-center gap-1.5 rounded-full bg-black/70 px-3 py-1.5 text-xs md:text-sm font-bold text-white whitespace-nowrap">
                        {time && <Clock className="w-3.5 h-3.5" />}
                        {time ?? releaseLabel(release)}
                    </span>
                </div>
                <h3 className="mt-2.5 text-sm font-semibold text-white truncate">{release.title}</h3>
                <p className="mt-0.5 text-xs text-zinc-400 truncate">{releaseDetail(release)}</p>
            </ReleaseLink>

            {HAS_RELEASE_ACTIONS && (
                <>
                    <div className="absolute top-2 right-2 flex gap-1.5 lg:opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                        <button type="button" onClick={() => share(release)} className={ACTION} aria-label={`Chia sẻ ${release.title}`}>
                            <Share2 className="w-4 h-4" />
                        </button>
                        {movie && (
                            <button type="button" onClick={() => favorite.mutate(release)} disabled={favorite.isPending} aria-pressed={movie.isFavorite} className={ACTION} aria-label={`Yêu thích ${release.title}`}>
                                <Bookmark className="w-4 h-4" fill={movie.isFavorite ? 'currentColor' : 'none'} />
                            </button>
                        )}
                    </div>

                    <button
                        type="button"
                        onClick={() => reminder.mutate(release)}
                        disabled={reminder.isPending}
                        aria-pressed={isReminded}
                        className={`mt-3 w-full flex items-center justify-center gap-2 rounded-md py-2 text-xs md:text-sm font-bold transition-colors ${
                            isReminded ? 'bg-[#e50914] text-white hover:bg-[#f01b26]' : 'bg-white/10 text-white hover:bg-white/20'
                        }`}
                    >
                        {isReminded ? <BellRing className="w-4 h-4" /> : <Bell className="w-4 h-4" />}
                        {isReminded ? 'Đã đặt nhắc' : 'Nhắc tôi'}
                    </button>
                </>
            )}
        </article>
    );
}
