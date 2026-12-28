'use client';

import { useEffect, useState } from 'react';
import { cornerPicker, hiddenMs, pictureInset, SHOW_MS, type Corner, type Inset } from '../../../lib/watermark-schedule';

const MARGIN_X = 14;
const MARGIN_Y = 10;

function placeIn(corner: Corner, inset: Inset): React.CSSProperties {
    const [vertical, horizontal] = corner.split('-');
    return { [vertical]: inset.y + MARGIN_Y, [horizontal]: inset.x + MARGIN_X };
}

/**
 * The viewer's account code over a protected video, so a leaked recording can be traced. To stay out of the way it is
 * small, keeps to the corners of the picture, and shows for a while, then hides. Someone who edits the page can remove
 * it: it deters, it does not prevent.
 */
export function AccountWatermark({ code, videoRef }: { code: string | null; videoRef: React.RefObject<HTMLVideoElement | null> }) {
    const [corner, setCorner] = useState<Corner>('top-right');
    const [visible, setVisible] = useState(false);
    const [inset, setInset] = useState<Inset>({ x: 0, y: 0 });

    useEffect(() => {
        if (!code) return;
        const nextCorner = cornerPicker();
        let timer: ReturnType<typeof setTimeout>;
        const show = () => {
            setCorner(nextCorner());
            setVisible(true);
            timer = setTimeout(hide, SHOW_MS);
        };
        const hide = () => {
            setVisible(false);
            timer = setTimeout(show, hiddenMs());
        };
        // Shown from the start, so a short recording of the opening carries the code too.
        show();
        return () => clearTimeout(timer);
    }, [code]);

    useEffect(() => {
        const video = videoRef.current;
        if (!code || !video) return;
        const measure = () => setInset(pictureInset(video.clientWidth, video.clientHeight, video.videoWidth, video.videoHeight));
        measure();
        const observer = new ResizeObserver(measure);
        observer.observe(video);
        video.addEventListener('loadedmetadata', measure);
        video.addEventListener('resize', measure);
        return () => {
            observer.disconnect();
            video.removeEventListener('loadedmetadata', measure);
            video.removeEventListener('resize', measure);
        };
    }, [code, videoRef]);

    if (!code) return null;
    return (
        <div
            aria-hidden
            className={`absolute z-[45] pointer-events-none select-none font-mono text-[10px] md:text-xs leading-none tracking-[0.15em] text-white/25 [text-shadow:0_0_2px_rgba(0,0,0,0.5)] transition-opacity duration-500 ${visible ? 'opacity-100' : 'opacity-0'}`}
            style={placeIn(corner, inset)}
        >
            {code}
        </div>
    );
}
