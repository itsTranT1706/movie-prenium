'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ChevronRight, Play } from 'lucide-react';
import { 
    HoverPreviewCard, 
    Carousel, 
    CarouselContent, 
    CarouselItem, 
    CarouselNavigation,
    ViewAllLink,
    type CarouselApi 
} from '@/shared/components/ui';
import { getWatchUrlId } from '@/shared/lib/utils/movie-url';
import { cn } from '@/shared/lib/utils';
import { motion, AnimatePresence } from 'framer-motion';

interface UpcomingMovie {
    id: string;
    externalId?: string;
    slug?: string;
    title: string;
    subtitle?: string;
    backdropUrl: string;
    releaseDate?: string;
    hasComingSoonBadge?: boolean;
}

interface UpcomingMoviesSectionProps {
    title?: string;
    movies?: UpcomingMovie[];
    viewAllHref?: string;
}

// ... defaultUpcomingMovies remains the same ...

function UpcomingMovieCard({ movie }: { movie: UpcomingMovie }) {
    const [imageLoaded, setImageLoaded] = useState(false);
    const [imageError, setImageError] = useState(false);

    return (
        <Link
            href={`/movies/${getWatchUrlId(movie as any) || movie.slug || movie.id}`}
            className="upcoming-movie-card group/card block"
        >
            {/* Card Container - Landscape aspect ratio */}
            <div className="relative w-56 lg:w-64 xl:w-72 aspect-[16/10] rounded-xl overflow-hidden bg-white/5 ring-1 ring-white/10 shadow-lg">
                {/* Shimmer Skeleton Placeholder */}
                {!imageLoaded && !imageError && (
                    <div className="absolute inset-0 bg-white/5 animate-pulse overflow-hidden">
                        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent skeleton-shimmer" />
                    </div>
                )}

                {/* Background Image */}
                {!imageError ? (
                    <img
                        src={movie.backdropUrl}
                        alt={movie.title}
                        className={cn(
                            "absolute inset-0 w-full h-full object-cover transition-all duration-700",
                            imageLoaded ? "opacity-100 scale-100" : "opacity-0 scale-100"
                        )}
                        loading="lazy"
                        onLoad={() => setImageLoaded(true)}
                        onError={() => setImageError(true)}
                    />
                ) : (
                    <div className="absolute inset-0 flex items-center justify-center bg-white/5">
                        <Play className="w-8 h-8 text-white/20" />
                    </div>
                )}

                {/* Gradient Overlay */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-80" />

                {/* Coming Soon Badge */}
                {movie.hasComingSoonBadge && (
                    <div className="absolute bottom-0 left-0 z-10">
                        <span className="flex px-3 py-1.5 bg-[#1f1f1f] text-white text-[10px] font-bold rounded-tr-xl shadow-md uppercase tracking-wider border-r border-t border-white/10">
                            Sắp chiếu
                        </span>
                    </div>
                )}

            </div>

            {/* Title Section */}
            <div className="mt-3">
                <h3 className="text-xs lg:text-sm font-semibold text-white line-clamp-1 group-hover/card:text-gray-200 transition-colors uppercase tracking-tight">
                    {movie.title}
                </h3>
                {movie.subtitle && (
                    <p className="text-[10px] text-gray-500 line-clamp-1 mt-0.5 italic">
                        {movie.subtitle}
                    </p>
                )}
            </div>
        </Link>
    );
}

/**
 * Upcoming Movies Carousel Section
 * "Phim Sắp Tới Trên Rổ" style horizontal carousel
 * with styled navigation arrows using shadcn/ui carousel
 */
export default function UpcomingMoviesSection({
    title = 'Coming Soon',
    movies = defaultUpcomingMovies,
    viewAllHref,
}: UpcomingMoviesSectionProps) {
    const [api, setApi] = useState<CarouselApi>();

    return (
        <section className="py-4 lg:py-6">
            <div className="w-full px-4 md:px-12 lg:px-16 2xl:px-12">
                {/* Header */}
                <div className="flex items-center justify-start gap-4 mb-6">
                    <h2 className="text-lg sm:text-xl md:text-2xl lg:text-3xl font-extrabold text-white uppercase tracking-widest border-l-4 border-[#ff2020] pl-4 shadow-black drop-shadow-lg leading-tight">
                        {title}
                    </h2>
                    {viewAllHref && (
                        <ViewAllLink href={viewAllHref} />
                    )}
                </div>

                {/* Carousel Container with styled arrows */}
                <Carousel
                    setApi={setApi}
                    opts={{
                        align: 'start',
                        loop: false,
                        slidesToScroll: 1,
                        containScroll: 'trimSnaps',
                    }}
                    className="w-full"
                >
                    <div className="relative group">
                        <CarouselNavigation 
                            onPrev={() => api?.scrollPrev()}
                            onNext={() => api?.scrollNext()}
                            containerClassName="z-30"
                        />

                        <CarouselContent className="-ml-3 lg:-ml-4">
                            {movies.map((movie) => (
                                <CarouselItem key={movie.id} className="pl-3 lg:pl-4 basis-auto">
                                    <UpcomingMovieCard movie={movie} />
                                </CarouselItem>
                            ))}
                        </CarouselContent>
                    </div>
                </Carousel>
            </div>
        </section>
    );
}

const defaultUpcomingMovies: UpcomingMovie[] = [
    {
        id: 'up1',
        title: 'Tiểu Yêu Quái Núi Lảng Lặng',
        subtitle: 'Nobody',
        backdropUrl: 'https://image.tmdb.org/t/p/w780/8b8R8l88Qje9dn9OE8PY05Nxl1X.jpg',
        hasComingSoonBadge: true,
    },
    {
        id: 'up2',
        title: 'Đại Ca',
        subtitle: 'Boss',
        backdropUrl: 'https://image.tmdb.org/t/p/w780/8Gxv8gSFCU0XGDykEGv7zR1n2ua.jpg',
        hasComingSoonBadge: true,
    },
    {
        id: 'up3',
        title: 'Anaconda: Đụng Độ Siêu Trăn',
        subtitle: 'Anaconda',
        backdropUrl: 'https://image.tmdb.org/t/p/w780/74xTEgt7R36Fvez8tKL8rLj5Bjs.jpg',
        hasComingSoonBadge: true,
    },
    {
        id: 'up4',
        title: 'Không Bông Tuyết Nào Trong Sạch',
        subtitle: 'The Woman in the White Car',
        backdropUrl: 'https://image.tmdb.org/t/p/w780/t6HIqrRAclMCA60NsSmeqe9RmNV.jpg',
        hasComingSoonBadge: true,
    },
    {
        id: 'up5',
        title: '96 Phút Sinh Tử',
        subtitle: '96 Minutes',
        backdropUrl: 'https://image.tmdb.org/t/p/w780/62HCnUTziyWcpDaBO2i1DX17ljH.jpg',
        hasComingSoonBadge: true,
    },
    {
        id: 'up6',
        title: 'Thunderbolts*',
        subtitle: 'Thunderbolts*',
        backdropUrl: 'https://image.tmdb.org/t/p/w780/oSxPbO5CbCuJXvLcLR8eqUCaj9M.jpg',
        hasComingSoonBadge: true,
    },
    {
        id: 'up7',
        title: 'Mickey 17',
        subtitle: 'Mickey 17',
        backdropUrl: 'https://image.tmdb.org/t/p/w780/1SdMNGLLvmf3gBqKKKZzqEBnzCW.jpg',
        hasComingSoonBadge: true,
    },
    {
        id: 'up8',
        title: 'Captain America: Brave New World',
        subtitle: 'Captain America 4',
        backdropUrl: 'https://image.tmdb.org/t/p/w780/pWHf4khOloNVfCxscsXFj3jj6gP.jpg',
        hasComingSoonBadge: true,
    },
];
