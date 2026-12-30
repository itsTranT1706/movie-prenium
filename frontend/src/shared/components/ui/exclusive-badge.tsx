/** The "P" of the PhePhim logo, white on nothing. */
function Mark({ className, alt = '' }: { className: string; alt?: string }) {
    // eslint-disable-next-line @next/next/no-img-element -- 4 KB, shown on every card: one cached file is enough
    return <img src="/logo-p-white.webp" alt={alt} className={className} />;
}

/** Marks a movie we host ourselves, in the corner of its card. The shadow keeps it readable on a light poster. */
export function ExclusiveBadge({ className = '' }: { className?: string }) {
    return <Mark alt="Độc quyền" className={`h-6 w-auto drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)] ${className}`} />;
}

/** The same above the title on the movie's own page. */
export function ExclusiveHeading({ className = '' }: { className?: string }) {
    return (
        <div className={`flex items-center gap-2.5 mb-2 ${className}`}>
            <Mark className="h-6 md:h-7 w-auto" />
            <span className="text-zinc-300 text-xs md:text-sm font-medium uppercase tracking-[0.3em]">Độc quyền</span>
        </div>
    );
}
