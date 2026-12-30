import { scoreLogo } from '@/shared/lib/film-info';

/** Who gave the score: their logo for the movies we host, the plain word the site has always shown for the others. */
export function ScoreName({ source, value, isExclusive, className = 'h-4' }: { source: string; value: string | number; isExclusive?: boolean; className?: string }) {
    if (!isExclusive) return <>{source}</>;
    // eslint-disable-next-line @next/next/no-img-element -- a small SVG gains nothing from the image optimizer
    return <img src={scoreLogo(source, value)} alt={source} title={source} className={`inline-block w-auto shrink-0 ${className}`} />;
}
