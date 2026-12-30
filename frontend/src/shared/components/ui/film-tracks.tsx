'use client';

import { useEffect, useState } from 'react';
import { Captions, ChevronDown, Volume2, type LucideIcon } from 'lucide-react';
import { apiClient } from '@/shared/lib/api';
import { BOX } from './movie-meta-badges';

const CHIP = `${BOX} h-7 md:h-8 px-2.5 md:px-3 rounded-lg text-[13px] md:text-[15px] font-medium`;

/** One language shows its name; several open into a list. */
function Tracks({ icon: Icon, summary, labels }: { icon: LucideIcon; summary: string; labels: string[] }) {
    const [open, setOpen] = useState(false);
    if (labels.length === 0) return null;
    if (labels.length === 1) return <span className={CHIP}><Icon aria-hidden className="w-4 h-4" />{labels[0]}</span>;
    return (
        <div className="relative" onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setOpen(false)}>
            <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} onKeyDown={(e) => e.key === 'Escape' && setOpen(false)} className={`${CHIP} outline-none hover:border-white/70 focus-visible:border-white transition-colors ${open ? '!border-white/70' : ''}`}>
                <Icon aria-hidden className="w-4 h-4" />
                {summary}
                <ChevronDown aria-hidden className={`w-4 h-4 transition-transform ${open ? 'rotate-180' : ''}`} />
            </button>
            {open && (
                <ul className="absolute left-0 top-full mt-1.5 z-30 min-w-full py-1 rounded-lg border border-white/35 bg-black/85 backdrop-blur-md text-left text-[13px] md:text-[15px] font-medium text-white">
                    {labels.map((label) => <li key={label} className="pl-[34px] md:pl-9 pr-3 py-1.5 whitespace-nowrap">{label}</li>)}
                </ul>
            )}
        </div>
    );
}

interface Subtitle {
    label?: string;
    language?: string;
}

/** The languages a movie we host can be heard and read in. */
export function FilmTracks({ movieId, isSeries, audio = [], className = '' }: { movieId: string; isSeries: boolean; audio?: string[]; className?: string }) {
    const [subtitles, setSubtitles] = useState<string[]>([]);

    useEffect(() => {
        let left = false;
        apiClient.get<Subtitle[]>(`/subtitles/${movieId}${isSeries ? '?episodeNumber=1' : ''}`)
            .then((answer) => {
                // This route answers with the bare list, not inside `data` as the others do.
                const list: unknown = Array.isArray(answer) ? answer : answer.data;
                if (left || !Array.isArray(list)) return;
                setSubtitles([...new Set((list as Subtitle[]).flatMap((s) => s.label || s.language || []))]);
            })
            .catch(() => undefined); // The page is complete without them.
        return () => { left = true; };
    }, [movieId, isSeries]);

    if (!audio.length && !subtitles.length) return null;
    return (
        <div className={`flex flex-wrap items-center gap-2.5 ${className}`}>
            <Tracks icon={Volume2} summary="Nhiều ngôn ngữ âm thanh" labels={audio} />
            <Tracks icon={Captions} summary="Nhiều phụ đề" labels={subtitles} />
        </div>
    );
}
