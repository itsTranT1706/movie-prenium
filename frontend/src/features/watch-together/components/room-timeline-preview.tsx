'use client';

import { useEffect, useState } from 'react';
import { previewAt, type PreviewTile } from '@/features/watch/lib/timeline-preview';

interface RoomTimelinePreviewProps {
    /** The player's timeline; the picture is placed inside it. */
    bar: HTMLElement;
    video: HTMLVideoElement;
    tiles: PreviewTile[];
}

/** The frame under the mouse, above the time that Artplayer shows. */
export function RoomTimelinePreview({ bar, video, tiles }: RoomTimelinePreviewProps) {
    const [position, setPosition] = useState<number | null>(null);
    useEffect(() => {
        const move = (event: PointerEvent) => {
            const { left, width } = bar.getBoundingClientRect();
            if (event.pointerType === 'mouse' && width > 0) setPosition(Math.min(1, Math.max(0, (event.clientX - left) / width)));
        };
        const leave = () => setPosition(null);
        bar.addEventListener('pointermove', move);
        bar.addEventListener('pointerleave', leave);
        return () => {
            bar.removeEventListener('pointermove', move);
            bar.removeEventListener('pointerleave', leave);
        };
    }, [bar]);

    const tile = position === null || !video.duration ? null : previewAt(tiles, position * video.duration);
    if (position === null || !tile) return null;
    return (
        <div
            data-timeline-preview
            className="absolute bottom-10 z-30 box-content -translate-x-1/2 rounded-md border-2 border-white/90 bg-zinc-900 shadow-2xl pointer-events-none"
            style={{
                // It stays inside of the bar at both ends.
                left: `clamp(${tile.width / 2}px, ${position * 100}%, calc(100% - ${tile.width / 2}px))`,
                width: tile.width,
                height: tile.height,
                backgroundImage: `url("${tile.url}")`,
                backgroundPosition: `-${tile.x}px -${tile.y}px`,
            }}
        />
    );
}
