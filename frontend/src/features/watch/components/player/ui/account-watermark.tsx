'use client';

import { useEffect, useState } from 'react';

const MOVE_EVERY_MS = 30_000;
const somewhere = () => ({ top: `${10 + Math.random() * 65}%`, left: `${5 + Math.random() * 70}%` });

/**
 * The viewer's account code over a protected video, so a leaked recording can be traced. It moves, so it cannot be cropped
 * or covered in one place. Someone who edits the page can remove it: it deters, it does not prevent.
 */
export function AccountWatermark({ code }: { code: string | null }) {
    const [position, setPosition] = useState(somewhere);

    useEffect(() => {
        if (!code) return;
        const timer = setInterval(() => setPosition(somewhere()), MOVE_EVERY_MS);
        return () => clearInterval(timer);
    }, [code]);

    if (!code) return null;
    return (
        <div
            aria-hidden
            className="absolute z-[45] pointer-events-none select-none font-mono text-sm md:text-lg tracking-[0.2em] text-white/25 [text-shadow:0_0_3px_rgba(0,0,0,0.5)]"
            style={position}
        >
            {code}
        </div>
    );
}
