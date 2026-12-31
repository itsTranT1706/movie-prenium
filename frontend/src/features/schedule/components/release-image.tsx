'use client';

import { useState } from 'react';
import { CinematicFallback } from '@/shared/components/ui';
import { optimizeImageUrl } from '@/shared/lib/utils/image-utils';
import type { ScheduledRelease } from '../api/schedule.service';
import { releaseImage } from '../lib/schedule';

export function ReleaseImage({ release, width }: { release: ScheduledRelease; width: 'w300' | 'w780' }) {
    const [isBroken, setIsBroken] = useState(false);
    const url = releaseImage(release);

    if (!url || isBroken) return <CinematicFallback title={release.title} variant="backdrop" />;
    return (
        <img
            src={optimizeImageUrl(url, width)}
            alt={release.title}
            loading="lazy"
            onError={() => setIsBroken(true)}
            className="absolute inset-0 w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
    );
}
