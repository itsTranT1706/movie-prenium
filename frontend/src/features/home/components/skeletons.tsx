import { SkeletonLoading } from "@/shared/components/ui";

export function UpcomingMoviesSkeleton() {
    return (
        <section className="py-4 lg:py-6">
            <div className="w-full px-4 md:px-12 lg:px-16 2xl:px-12">
                <div className="flex items-center justify-between mb-4">
                    <div className="h-8 w-48 bg-white/5 border-l-4 border-[#ff2020] animate-pulse rounded-r" />
                </div>
                <div className="flex gap-3 lg:gap-4 overflow-hidden">
                    {Array.from({ length: 6 }).map((_, i) => (
                        <div key={i} className="flex-shrink-0">
                            <div className="relative w-56 lg:w-64 xl:w-72 aspect-[16/10] bg-white/5 rounded-xl animate-pulse overflow-hidden">
                                <div className="absolute bottom-0 left-0 w-20 h-6 bg-white/10 rounded-tr-xl" />
                            </div>
                            <div className="mt-2 space-y-1.5">
                                <div className="h-4 w-40 bg-white/5 rounded animate-pulse" />
                                <div className="h-3 w-24 bg-white/5 rounded animate-pulse" />
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
}

export function TheaterMoviesSkeleton() {
    return (
        <section className="py-3 md:py-4 lg:py-6">
            <div className="container px-4 md:px-6">
                <div className="flex items-center justify-between mb-3 md:mb-4">
                    <div className="h-7 w-48 bg-white/10 rounded animate-pulse" />
                </div>
                <div className="flex items-center gap-2 md:gap-3 lg:gap-4">
                    <div className="flex-1 relative bg-[#1a1a2e] rounded-xl md:rounded-2xl overflow-hidden aspect-[16/9] md:aspect-[21/9] lg:aspect-[21/8]">
                        <div className="absolute inset-0 bg-white/5 animate-pulse" />
                        <div className="absolute bottom-0 left-0 right-0 p-3 md:p-4 lg:p-6">
                            <div className="flex gap-3 md:gap-4 lg:gap-6 items-end">
                                <div className="flex-shrink-0 w-16 md:w-24 lg:w-32 aspect-[2/3] bg-white/10 rounded-md animate-pulse" />
                                <div className="flex-1 pb-1 space-y-2">
                                    <div className="h-6 w-1/2 bg-white/10 rounded animate-pulse" />
                                    <div className="h-4 w-1/3 bg-white/10 rounded animate-pulse" />
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}

export function TrendingSectionSkeleton() {
    return (
        <section className="py-4 lg:py-6 bg-[#0a0a0a]">
            <div className="container">
                <div className="border-t border-white/10 pt-4 mb-4" />

                {/* Desktop Grid Skeleton */}
                <div className="hidden lg:grid grid-cols-4 divide-x divide-white/10">
                    {Array.from({ length: 4 }).map((_, colIndex) => (
                        <div key={colIndex} className="px-5 first:pl-0 last:pr-0">
                            <div className="flex items-center gap-2 mb-3">
                                <div className="w-4 h-4 rounded-full bg-white/10" />
                                <div className="h-4 w-24 bg-white/10 rounded" />
                            </div>
                            <div className="flex flex-col gap-2">
                                {Array.from({ length: 5 }).map((_, i) => (
                                    <div key={i} className="flex items-center gap-3 h-[72px] px-2 animate-pulse">
                                        <div className="w-5 h-5 bg-white/10 rounded" />
                                        <div className="w-5 h-4 bg-white/10 rounded" />
                                        <div className="w-10 h-14 bg-white/10 rounded" />
                                        <div className="flex-1 space-y-2">
                                            <div className="h-3 bg-white/10 rounded w-3/4" />
                                            <div className="h-2 bg-white/10 rounded w-1/2" />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    ))}
                </div>

                {/* Mobile Skeleton */}
                <div className="lg:hidden flex gap-4 overflow-hidden">
                    {Array.from({ length: 3 }).map((_, i) => (
                        <div key={i} className="w-[280px] flex-shrink-0">
                            <div className="h-4 w-32 bg-white/10 rounded mb-4" />
                            <div className="space-y-2">
                                {Array.from({ length: 5 }).map((_, j) => (
                                    <div key={j} className="h-12 bg-white/5 rounded" />
                                ))}
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
}

export function Top10MoviesSkeleton() {
    return (
        <section className="py-8 bg-gradient-to-b from-black to-[#0a0a0a]">
            <div className="container relative">
                {/* Title skeleton */}
                <div className="h-7 w-52 bg-white/10 rounded animate-pulse mb-8" />

                <div className="flex gap-2 overflow-hidden">
                    {Array.from({ length: 6 }).map((_, i) => (
                        <div key={i} className="flex-shrink-0 flex items-end">
                            {/* Big rank number */}
                            <div className="relative flex-shrink-0" style={{ width: '80px' }}>
                                <div className="h-[120px] md:h-[160px] bg-white/5 rounded animate-pulse" />
                            </div>
                            {/* Poster card */}
                            <div className="relative w-[120px] md:w-[150px] -ml-6">
                                <div className="aspect-[2/3] bg-white/8 rounded-xl animate-pulse" />
                            </div>
                        </div>
                    ))}
                </div>

                {/* Titles below cards */}
                <div className="flex gap-2 mt-3 overflow-hidden">
                    {Array.from({ length: 6 }).map((_, i) => (
                        <div key={i} className="flex-shrink-0 w-[190px] md:w-[220px] space-y-1.5 pl-16">
                            <div className="h-3.5 w-28 bg-white/10 rounded animate-pulse" />
                            <div className="h-3 w-20 bg-white/5 rounded animate-pulse" />
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
}

export function MovieRowSkeleton() {
    return (
        <section className="py-4 lg:py-6">
            <div className="container">
                <div className="flex items-center justify-between mb-4">
                    <div className="h-6 w-48 bg-white/10 rounded animate-pulse" />
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3 md:gap-4">
                    {Array.from({ length: 6 }).map((_, i) => (
                        <div key={i} className="aspect-[2/3] bg-white/10 rounded-lg animate-pulse" />
                    ))}
                </div>
            </div>
        </section>
    )
}

export function WideCuratedSkeleton() {
    return (
        <section className="py-1 lg:py-2 overflow-hidden">
            <div className="w-full px-4 md:px-12 lg:px-16">
                {/* Title skeleton */}
                <div className="flex items-center gap-3 mb-4">
                    <div className="w-1 h-7 bg-red-600 rounded-r" />
                    <div className="h-6 w-52 bg-white/10 rounded animate-pulse" />
                </div>

                {/* Cards row */}
                <div className="flex gap-4 md:gap-6 overflow-hidden">
                    {Array.from({ length: 5 }).map((_, i) => (
                        <div key={i} className="flex-shrink-0 w-[220px] sm:w-[260px] md:w-[300px] lg:w-[320px]">
                            {/* Backdrop 16:9 */}
                            <div className="w-full aspect-video bg-white/8 rounded-xl animate-pulse" />

                            {/* Info row below */}
                            <div className="mt-2.5 flex gap-3">
                                {/* Mini poster overlapping */}
                                <div className="flex-shrink-0 w-11 -mt-6 relative z-10">
                                    <div className="aspect-[2/3] bg-white/10 rounded-lg animate-pulse" />
                                </div>
                                {/* Text lines */}
                                <div className="flex-1 pt-1 space-y-2">
                                    <div className="h-3.5 w-36 bg-white/10 rounded animate-pulse" />
                                    <div className="h-2.5 w-24 bg-white/5 rounded animate-pulse" />
                                    <div className="h-2 w-28 bg-white/5 rounded animate-pulse" />
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
}
