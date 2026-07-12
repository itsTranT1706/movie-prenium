import { useState, useEffect, useMemo } from 'react';
import { watchHistoryService, WatchHistoryItem } from '@/features/movies';
import { getWatchUrlId } from '@/shared/lib/utils/movie-url';
import { useAuth } from '@/features/auth';

export function useMovieDetail(movie: any, seasons: any[]) {
    const { isAuthenticated } = useAuth();
    const [watchProgress, setWatchProgress] = useState<WatchHistoryItem | null>(null);
    const [particles, setParticles] = useState<{ id: number; angle: number; distance: number; size: number; delay: number; color: string }[]>([]);

    useEffect(() => {
        if (!isAuthenticated || !movie) return;
        watchHistoryService.getContinueWatching(50).then((list: WatchHistoryItem[]) => {
            const found = list.find((item: WatchHistoryItem) => {
                const m = (item as any).movie;
                if (!m) return false;
                return (
                    (m.id && movie.id && m.id === movie.id) ||
                    (m.externalId && movie.externalId && m.externalId === movie.externalId) ||
                    (m.slug && movie.slug && m.slug === movie.slug) ||
                    (m.id && movie.externalId && m.id === movie.externalId) ||
                    (m.externalId && movie.id && m.externalId === movie.id)
                );
            });
            setWatchProgress(found || null);
        }).catch(() => setWatchProgress(null));
    }, [isAuthenticated, movie]);

    const isUpcoming = useMemo(() => !(seasons && seasons.length > 0 && getWatchUrlId(movie)), [movie, seasons]);

    const formatTime = (secs: number) => {
        const h = Math.floor(secs / 3600);
        const m = Math.floor((secs % 3600) / 60);
        const s = Math.floor(secs % 60);
        if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
        return `${m}:${String(s).padStart(2, '0')}`;
    };

    const progressPercent = (() => {
        if (!watchProgress) return 0;
        const wt = (watchProgress as any).watchedTime ?? 0;
        const dur = (watchProgress as any).duration ?? 0;
        if (!dur) return 0;
        return Math.min(100, Math.round((wt / dur) * 100));
    })();

    const continueWatchUrl = (() => {
        const base = `/watch/${getWatchUrlId(movie)}`;
        if (!watchProgress) return base;

        const epNum = watchProgress.episodeNumber;
        const srvName = (watchProgress as any).serverName as string | undefined;

        let serverId: string | undefined;
        if (srvName && seasons?.length) {
            let matched = seasons.find((s: any) => s.id === srvName);
            if (!matched) matched = seasons.find((s: any) => s.name === srvName);
            if (!matched) {
                matched = seasons.find((s: any) =>
                    s.name?.toLowerCase().includes(srvName.toLowerCase()) ||
                    srvName.toLowerCase().includes(s.name?.toLowerCase())
                );
            }
            if (matched) serverId = matched.id;
        }

        if (!serverId && seasons?.length > 0) {
            serverId = seasons[0].id;
        }

        const params = new URLSearchParams();
        if (serverId) params.set('server', serverId);
        if (epNum && epNum > 0) params.set('episode', `e${epNum}`);
        params.set('resume', 'true');
        const qs = params.toString();
        return qs ? `${base}?${qs}` : base;
    })();

    const continueLabel = (() => {
        if (!watchProgress) return null;
        const ep = watchProgress.episodeNumber;
        const wt = (watchProgress as any).watchedTime ?? 0;
        const dur = (watchProgress as any).duration ?? 0;
        const remaining = dur > wt ? dur - wt : 0;
        if (ep && ep > 0) {
            return { epText: `Tập ${ep}`, timeText: remaining > 0 ? `còn ${formatTime(remaining)}` : '' };
        }
        return { epText: '', timeText: wt > 0 ? formatTime(wt) : '' };
    })();

    const triggerExplosion = () => {
        const colors = ['bg-rose-500', 'bg-amber-400', 'bg-red-500', 'bg-pink-500', 'bg-yellow-300', 'bg-rose-400'];
        const newParticles = Array.from({ length: 12 }).map((_, idx) => ({
            id: Date.now() + idx + Math.random(),
            angle: (idx * 30) + Math.random() * 15,
            distance: 30 + Math.random() * 30,
            size: 4 + Math.random() * 3,
            delay: Math.random() * 0.05,
            color: colors[Math.floor(Math.random() * colors.length)]
        }));

        setParticles(newParticles);
        setTimeout(() => setParticles([]), 850);
    };

    return {
        watchProgress,
        isUpcoming,
        progressPercent,
        continueWatchUrl,
        continueLabel,
        particles,
        triggerExplosion
    };
}
