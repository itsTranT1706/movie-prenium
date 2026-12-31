'use client';

import type { ReactNode } from 'react';
import { NavigationLink } from '@/shared/components/ui';
import { getWatchUrlId } from '@/shared/lib/utils/movie-url';
import type { ScheduledRelease } from '../api/schedule.service';

/** Opens the movie's page; plain content while the catalog does not have the movie. */
export function ReleaseLink({ release, className, children }: { release: ScheduledRelease; className?: string; children: ReactNode }) {
    const id = release.movie && getWatchUrlId(release.movie);
    return id
        ? <NavigationLink href={`/movies/${id}`} className={className}>{children}</NavigationLink>
        : <div className={className}>{children}</div>;
}
