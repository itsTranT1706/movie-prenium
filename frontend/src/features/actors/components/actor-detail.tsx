'use client';

import { useState } from 'react';
import { Movie as GlobalMovie, ActorProfile } from '@/types';
import { 
    MovieCard, 
    Movie, 
    StageSpotlight, 
    NavigationLink, 
    Carousel, 
    CarouselContent, 
    CarouselItem, 
    CarouselNavigation, 
    type CarouselApi,
    TabSwitcher,
    type TabItem,
    MoviesTimeline,
    BackButton
} from '@/shared/components/ui';
import { ArrowLeft, MapPin, Calendar, Info, Grid, Clock, User } from 'lucide-react';
import { CinematicFallback } from '@/shared/components/ui/cinematic-fallback';

export default function ActorDetailPage({ initialProfile }: { initialProfile: ActorProfile }) {
    const [profile] = useState<ActorProfile>(initialProfile);
    const [viewMode, setViewMode] = useState<'grid' | 'timeline'>('grid');

    // Format date helper
    const formatDate = (dateString: string | null | undefined) => {
        if (!dateString) return 'N/A';
        try {
            return new Date(dateString).toLocaleDateString('vi-VN', {
                year: 'numeric',
                month: 'long',
                day: 'numeric'
            });
        } catch {
            return 'N/A';
        }
    };



    // Map global movies to MovieCard movies and resolve release year
    const displayMovies: Movie[] = (profile.movies || []).map((m: GlobalMovie) => {
        let resolvedYear = m.year;
        if (!resolvedYear && m.releaseDate) {
            const match = m.releaseDate.match(/^(\d{4})/);
            if (match) resolvedYear = parseInt(match[1], 10);
        }

        return {
            ...m,
            id: m.id,
            duration: m.duration ? m.duration.toString() : undefined,
            year: resolvedYear || undefined
        };
    });

    const actorDisplayName = profile.name || 'Diễn viên';

    return (
        <div className="min-h-screen bg-[#0a0a0a] pt-16 lg:pt-20 relative overflow-hidden">
            <StageSpotlight color="purple" intensity="medium" />

            <div className="container mx-auto px-4 py-6 relative z-10">
                <BackButton href="/cast-crew" label="Quay lại" />

                <div className="flex flex-col lg:flex-row gap-8 lg:gap-12">
                    {/* Sidebar - Actor Info */}
                    <div className="w-full lg:w-72 flex-shrink-0 lg:border-r lg:border-white/10 lg:pr-8">
                        <div className="sticky top-24 space-y-6">
                            {/* Avatar */}
                            <div className="relative w-48 lg:w-full mx-auto lg:mx-0 aspect-[2/3] rounded-2xl overflow-hidden shadow-2xl border border-white/10 group">
                                {profile.profileUrl ? (
                                    <img
                                        src={profile.profileUrl}
                                        alt={actorDisplayName}
                                        className="w-full h-full object-cover"
                                    />
                                ) : (
                                    <div className="w-full h-full relative">
                                        <CinematicFallback />
                                    </div>
                                )}
                            </div>

                            {/* Name & Basic Info */}
                            <div>
                                <h1 className="text-3xl font-bold text-white mb-2">{actorDisplayName}</h1>
                                <p className="text-primary font-medium">{profile.knownForDepartment || 'Diễn viên'}</p>
                            </div>

                            {/* Detailed Stats */}
                            <div className="space-y-4 pt-4 border-t border-white/10">
                                {profile.birthday && (
                                    <div className="flex items-start gap-3 text-sm">
                                        <Calendar className="w-4 h-4 text-white/40 mt-0.5" />
                                        <div>
                                            <p className="text-white/40 mb-0.5">Ngày sinh</p>
                                            <p className="text-white">{formatDate(profile.birthday)}</p>
                                            {profile.deathday && (
                                                <p className="text-white/60 text-xs mt-1">
                                                    (Mất: {formatDate(profile.deathday)})
                                                </p>
                                            )}
                                        </div>
                                    </div>
                                )}

                                {profile.placeOfBirth && (
                                    <div className="flex items-start gap-3 text-sm">
                                        <MapPin className="w-4 h-4 text-white/40 mt-0.5" />
                                        <div>
                                            <p className="text-white/40 mb-0.5">Nơi sinh</p>
                                            <p className="text-white">{profile.placeOfBirth}</p>
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* Biography */}
                            {profile.biography && (
                                <div className="pt-4 border-t border-white/10">
                                    <div className="flex items-center gap-2 mb-2">
                                        <Info className="w-4 h-4 text-white/40" />
                                        <h3 className="text-sm font-medium text-white/40">Tiểu sử</h3>
                                    </div>
                                    <p className="text-sm text-gray-300 leading-relaxed line-clamp-[10] hover:line-clamp-none transition-all cursor-pointer">
                                        {profile.biography}
                                    </p>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Main Content - Movie Grid / Timeline */}
                    <div className="flex-1 min-w-0">
                        {/* Header of movie section with view toggles */}
                        <div className="mb-8 flex flex-col sm:flex-row sm:items-center justify-between border-b border-white/10 pb-4 gap-4">
                            <div className="flex items-baseline gap-3">
                                <h2 className="text-2xl font-bold text-white">Các phim đã tham gia</h2>
                                <span className="text-sm text-white/40 font-medium">
                                    {displayMovies.length} phim
                                </span>
                            </div>

                            {/* Toggle Button - uses shared TabSwitcher component */}
                            <TabSwitcher
                                tabs={[
                                    { value: 'grid',     label: 'Tất cả',    icon: <Grid className="w-3.5 h-3.5" /> },
                                    { value: 'timeline', label: 'Thời gian', icon: <Clock className="w-3.5 h-3.5" /> },
                                ] satisfies TabItem<'grid' | 'timeline'>[]}
                                value={viewMode}
                                onChange={(v) => setViewMode(v as 'grid' | 'timeline')}
                                className="self-start sm:self-auto"
                            />
                        </div>

                        {displayMovies.length > 0 ? (
                            viewMode === 'grid' ? (
                                /* Standard Grid View */
                                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7 gap-4">
                                    {displayMovies.map((movie, index) => (
                                        <MovieCard
                                            key={movie.id}
                                            movie={{
                                                ...movie,
                                                duration: movie.duration ? `${movie.duration} phút` : undefined,
                                            }}
                                            enablePreview={true}
                                            priority={index < 6}
                                        />
                                    ))}
                                </div>
                            ) : (
                                /* Vertical Timeline View */
                                <MoviesTimeline movies={displayMovies} alignWithSidebar={true} />
                            )
                        ) : (
                            <div className="py-20 text-center">
                                <p className="text-white/40">Chưa có thông tin phim.</p>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
