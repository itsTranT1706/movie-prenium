'use client';

import { useEffect, useState } from 'react';
import { Check, Info } from 'lucide-react';
import { apiClient } from '@/shared/lib/api';

interface Match {
    /** Percent. */
    score: number;
    /** Sentences for the viewer, the strongest first. */
    reasons: string[];
}

/** How well a movie fits what the viewer watched and liked, and why. Nothing while too little is known about them. */
export function MatchScore({ movieId }: { movieId: string }) {
    const [match, setMatch] = useState<Match | null>(null);
    const [open, setOpen] = useState(false);

    useEffect(() => {
        let left = false;
        apiClient.get<Match | null>(`/recommendations/match/${movieId}`)
            .then(({ data }) => { if (!left) setMatch(data?.reasons?.length ? data : null); })
            .catch(() => undefined); // The page is complete without it.
        return () => { left = true; };
    }, [movieId]);

    if (!match) return null;
    return (
        // On a phone it has a line of its own: the panel below is nearly as wide as the screen.
        <span className="w-full md:w-auto flex items-center justify-center gap-3">
            <span
                className="relative inline-flex"
                onPointerEnter={(e) => e.pointerType === 'mouse' && setOpen(true)}
                onPointerLeave={(e) => e.pointerType === 'mouse' && setOpen(false)}
            >
                <button
                    type="button"
                    aria-expanded={open}
                    onClick={() => setOpen(true)}
                    onBlur={() => setOpen(false)}
                    onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}
                    className="inline-flex items-center gap-1.5 text-[#46d369] text-sm md:text-[15px] font-bold whitespace-nowrap outline-none focus-visible:underline"
                >
                    {match.score}% phù hợp với bạn
                    <Info aria-label="Tại sao?" className="w-3.5 h-3.5 text-zinc-400" />
                </button>
                {open && (
                    // The padding bridges the gap, so that the pointer can move onto the panel.
                    <span className="absolute top-full left-1/2 -translate-x-1/2 md:left-0 md:translate-x-0 z-30 pt-2">
                        <span className="block w-[320px] md:w-[410px] px-4 py-3 rounded-lg border border-white/35 bg-black/90 backdrop-blur-md text-left text-white">
                            <span className="block text-sm md:text-[15px] font-bold mb-2">Tại sao phim này phù hợp với bạn?</span>
                            {match.reasons.map((reason) => (
                                <span key={reason} className="flex gap-2 py-1 text-[13px] md:text-sm leading-snug text-zinc-200">
                                    <Check aria-hidden className="w-4 h-4 mt-px shrink-0 text-[#46d369]" />
                                    {reason}
                                </span>
                            ))}
                        </span>
                    </span>
                )}
            </span>
            <span aria-hidden className="hidden md:block w-px h-4 bg-white/20" />
        </span>
    );
}
