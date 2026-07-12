'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { MovieCard, StageSpotlight, TabSwitcher, type TabItem, MoviesTimeline, BackButton } from '@/shared/components/ui';
import { Building2, Globe, Film, Grid, Clock, ArrowLeft } from 'lucide-react';

interface ProductionCompanyDetail {
    id: string;
    externalId: string;
    name: string;
    logoUrl: string | null;
    backdropUrl: string | null;
    originCountry: string | null;
    movies: any[];
}

export default function CompanyDetailClient({ initialCompany }: { initialCompany: ProductionCompanyDetail }) {
    const router = useRouter();
    const [company] = useState<ProductionCompanyDetail>(initialCompany);
    const [viewMode, setViewMode] = useState<'grid' | 'timeline'>('grid');

    if (!company) {
        return null;
    }

    return (
        <div className="min-h-screen bg-[#0a0a0a] text-white pt-32 relative overflow-hidden pb-16">
            {company.backdropUrl ? (
                <div className="absolute top-0 left-0 w-full h-[500px] z-0 pointer-events-none">
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0a0a0a] via-[#0a0a0a]/40 to-transparent z-10" />
                    <div className="absolute inset-0 bg-gradient-to-r from-[#0a0a0a] via-transparent to-transparent z-10" />
                    <img 
                        src={company.backdropUrl} 
                        alt={`${company.name} backdrop`} 
                        className="w-full h-full object-cover object-top opacity-80"
                    />
                </div>
            ) : (
                <StageSpotlight color="red" intensity="medium" />
            )}

            <div className="container mx-auto px-4 md:px-12 max-w-7xl relative z-10">
                {/* Back Button */}
                <BackButton href="/cast-crew" label="Quay lại" />

                {/* Company Banner / Detail Header */}
                <div className="flex flex-col md:flex-row gap-8 items-center md:items-start mb-12">
                    {/* Logo display */}
                    <div className="w-48 aspect-[4/3] relative flex items-center justify-center shrink-0">
                        {company.logoUrl ? (
                            <img
                                src={company.logoUrl}
                                alt={company.name}
                                className="w-full h-full object-contain drop-shadow-xl"
                            />
                        ) : (
                            <Building2 className="w-16 h-16 text-zinc-600 drop-shadow-xl" />
                        )}
                    </div>

                    <h1 className="sr-only">{company.name}</h1>
                </div>

                {/* Associated Movies List */}
                <div>
                    <div className="mb-8 flex flex-col sm:flex-row sm:items-center justify-between border-b border-white/10 pb-4 gap-4">
                        <div className="flex items-baseline gap-3">
                            <h2 className="text-2xl font-bold text-white">Tác phẩm liên kết</h2>
                            <span className="text-sm text-white/40 font-medium">
                                {company.movies?.length || 0} phim
                            </span>
                        </div>

                        {/* Toggle Button */}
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

                    {company.movies && company.movies.length > 0 ? (
                        viewMode === 'grid' ? (
                            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7 gap-4">
                                {company.movies.map((movie) => (
                                    <MovieCard
                                        key={movie.id}
                                        movie={{
                                            ...movie,
                                            duration: movie.duration ? `${movie.duration} phút` : undefined,
                                        }}
                                        enablePreview={true}
                                    />
                                ))}
                            </div>
                        ) : (
                            <MoviesTimeline movies={company.movies || []} />
                        )
                    ) : (
                        <div className="py-20 text-center bg-zinc-950/20 border border-zinc-900/50 rounded-xl">
                            <p className="text-zinc-500 text-sm">
                                Chưa có phim nào của hãng này được liên kết trong hệ thống của bạn.
                            </p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
