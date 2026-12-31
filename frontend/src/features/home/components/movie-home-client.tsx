'use client';
import { cleanHtml } from '@/shared/lib/utils';

import React from 'react';
import HeroBanner from './hero-banner';
import { MobileHeroCarousel } from './mobile-hero-carousel';
import { ContinueWatchingWrapper } from './continue-watching-wrapper';
import GenreCardGrid from './genre-card-grid';
import { ScheduleSection } from '@/features/schedule';
import { LazySection } from '@/shared/components/ui';
import { ageLabel } from '@/shared/lib/film-info';

interface MovieHomeClientProps {
  topBanners: any[];
  children?: React.ReactNode;
}

export default function MovieHomeClient({ topBanners, children }: MovieHomeClientProps) {
  // Map top banners for hero section
  const featuredMovies = (topBanners || []).map((banner) => {
    const parsedYear = banner.releaseDate ? new Date(banner.releaseDate).getFullYear() : null;
    const movie = banner.movie;
    return {
      id: movie?.id || banner.id,
      externalId: movie?.externalId || banner.externalId,
      slug: movie?.slug || banner.slug,
      provider: movie?.provider || banner.provider,
      title: banner.title,
      description: cleanHtml(movie?.description || banner.description || ''),
      logoUrl: banner.logoUrl,
      posterUrl: banner.posterUrl || '',
      backdropUrl: banner.backdropUrl || '',
      trailerUrl: banner.trailerUrl,
      rating: banner.rating || 0,
      year: (parsedYear && parsedYear > 1970) ? parsedYear : '',
      quality: 'HD',
      genre: banner.genres?.length > 0 ? banner.genres.join(', ') : 'Movie',
      isNew: true,
      genres: banner.genres || [],
      duration: banner.duration ? `${Math.floor(banner.duration / 60)}h ${banner.duration % 60}m` : '',
      episodeCurrent: banner.episodeCurrent || '',
      ageRating: movie ? ageLabel(movie, '13+') : '13+',
      isExclusive: movie?.isExclusive,
      info: movie?.info,
    };
  }).slice(0, 6);

  return (
    <div className="min-h-screen bg-[#0a0a0a]">
      {/* Hero Banner - Desktop */}
      <div className="hidden lg:block">
        <HeroBanner
          movies={featuredMovies}
          isLoading={false}
          key={`hero-desktop-${featuredMovies.length}`}
        />
      </div>

      {/* Hero Banner - Mobile */}
      <div className="lg:hidden">
        <MobileHeroCarousel
          movies={featuredMovies}
        />
      </div>

      {/* Content sections */}
      <div className="relative z-10 -mt-2 lg:-mt-6">
        {/* Genre Section */}
        <div className="hidden lg:block">
          <LazySection minHeight="200px">
            <GenreCardGrid />
          </LazySection>
        </div>

        {/* Continue Watching */}
        <LazySection minHeight="200px">
          <ContinueWatchingWrapper />
        </LazySection>

        {/* Release schedule */}
        <LazySection minHeight="200px">
          <ScheduleSection />
        </LazySection>

        {/* Dynamic Curated Sections (passed as children from Server Component parent) */}
        {children}
      </div>
    </div>
  );
}
