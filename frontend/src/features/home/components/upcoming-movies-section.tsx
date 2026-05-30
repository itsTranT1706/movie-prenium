'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ChevronRight, Play, Bell, Loader2 } from 'lucide-react';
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
import { useFavorite } from '@/shared/hooks/use-favorite';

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

    const movieId = movie.externalId || movie.id;
    const {
        isFavorite,
        notifyWhenAvailable,
        isLoadingFavorite,
        isLoadingNotify,
        toggleFavorite,
        toggleAvailabilityNotification,
    } = useFavorite(movieId, {
        movieData: {
            title: movie.title,
            originalTitle: movie.title,
            mediaType: 'movie',
            posterUrl: movie.backdropUrl,
            backdropUrl: movie.backdropUrl,
            releaseDate: movie.releaseDate,
            genres: [],
            provider: 'tmdb',
            description: movie.subtitle || '',
        }
    });

    const [isShaking, setIsShaking] = useState(false);
    const [particles, setParticles] = useState<{ id: number; angle: number; distance: number; size: number; delay: number; color: string }[]>([]);

    const isSubscribed = isFavorite && notifyWhenAvailable;
    const isLoading = isLoadingFavorite || isLoadingNotify;

    const triggerExplosion = () => {
        setIsShaking(true);
        setTimeout(() => setIsShaking(false), 600);

        // Generate 10 tiny sparkle particles shooting out in a circle
        const colors = ['bg-rose-500', 'bg-amber-400', 'bg-red-500', 'bg-pink-500', 'bg-yellow-300', 'bg-rose-400'];
        const newParticles = Array.from({ length: 10 }).map((_, idx) => ({
            id: Date.now() + idx + Math.random(),
            angle: (idx * 36) + Math.random() * 15,
            distance: 25 + Math.random() * 25,
            size: 4 + Math.random() * 3,
            delay: Math.random() * 0.05,
            color: colors[Math.floor(Math.random() * colors.length)]
        }));

        setParticles(newParticles);
        setTimeout(() => setParticles([]), 850);
    };

    const handleBellClick = async (e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();

        if (isLoading) return;

        if (!isSubscribed) {
            // If enabling reminder, trigger shake and sparkles
            triggerExplosion();
        }
        
        toggleAvailabilityNotification();
    };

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

                {/* Bell Reminder Button Container */}
                <div className="absolute top-2.5 right-2.5 z-20 pointer-events-auto flex items-center justify-center w-8 h-8">
                    <button
                        onClick={handleBellClick}
                        disabled={isLoading}
                        className={cn(
                            "relative p-2 rounded-full backdrop-blur-md transition-all active:scale-95 group shadow-lg border flex items-center justify-center",
                            isSubscribed 
                                ? "bg-rose-600/90 hover:bg-rose-600 border-rose-500 text-white" 
                                : "bg-black/60 hover:bg-black/80 border-white/10 text-white/80 hover:text-white"
                        )}
                        title={isSubscribed ? "Tắt nhắc nhở" : "Nhắc nhở tôi khi phim có bản xem"}
                    >
                        {isLoading ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                            <Bell className={cn(
                                "w-4 h-4 transition-transform origin-top",
                                isSubscribed && "fill-white",
                                isShaking && "animate-bell-shake"
                            )} />
                        )}
                    </button>

                    {/* Particle Explosion */}
                    {particles.map((p) => {
                        const rad = (p.angle * Math.PI) / 180;
                        const x = Math.cos(rad) * p.distance;
                        const y = Math.sin(rad) * p.distance;
                        return (
                            <span
                                key={p.id}
                                className={cn("absolute rounded-full pointer-events-none animate-particle-pop z-30", p.color)}
                                style={{
                                    left: '50%',
                                    top: '50%',
                                    width: `${p.size}px`,
                                    height: `${p.size}px`,
                                    marginLeft: `${-p.size/2}px`,
                                    marginTop: `${-p.size/2}px`,
                                    '--pop-x': `${x}px`,
                                    '--pop-y': `${y}px`,
                                    animationDelay: `${p.delay}s`,
                                } as React.CSSProperties}
                            />
                        );
                    })}
                </div>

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
        <>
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
            <style jsx global>{`
              @keyframes bell-shake {
                0%, 100% { transform: rotate(0); }
                15% { transform: rotate(18deg); }
                30% { transform: rotate(-14deg); }
                45% { transform: rotate(10deg); }
                60% { transform: rotate(-7deg); }
                75% { transform: rotate(4deg); }
              }
              .animate-bell-shake {
                animation: bell-shake 0.6s ease-in-out;
              }
              @keyframes particle-pop {
                0% {
                  transform: translate(0, 0) scale(0);
                  opacity: 1;
                }
                50% {
                  opacity: 1;
                }
                100% {
                  transform: translate(var(--pop-x), var(--pop-y)) scale(1);
                  opacity: 0;
                }
              }
              .animate-particle-pop {
                animation: particle-pop 0.82s cubic-bezier(0.1, 0.8, 0.3, 1) forwards;
              }
            `}</style>
        </>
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
