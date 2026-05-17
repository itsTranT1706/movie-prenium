import {
  HeroBanner,
  MobileHeroCarousel,
  ContinueWatchingWrapper,
  GenreCardGrid,
  DynamicCuratedSections,
} from '@/features/home';
import { LazySection } from '@/shared/components/ui';
import { serverApi } from '@/shared/lib/api/server';
import { SplashIntro } from '@/features/home';


// ISR: revalidate every 60 seconds instead of always server-rendering
// → trang được cache, load cực nhanh, ảnh hiện ngay
export const revalidate = 60;

/**
 * Homepage - Movie Streaming Platform
 * 
 * Optimized for OPhim-centric architecture:
 * 1. Uses admin-managed Curated Lists via DynamicCuratedSections.
 * 2. Removed legacy TMDB-dependent list fetching.
 */
export default async function HomePage() {
  // Fetch top banners on server (Admin managed)
  let topBannerData: any[] = [];

  try {
    topBannerData = await serverApi.getTopBanners();
  } catch (error) {
    console.error('[HomePage] Failed to fetch top banners:', error);
  }

  // Map top banners for hero section
  const featuredMovies = (topBannerData || []).map((banner) => {
    const parsedYear = banner.releaseDate ? new Date(banner.releaseDate).getFullYear() : null;
    return {
      id: banner.id,
      externalId: banner.externalId,
      slug: banner.slug,
      provider: banner.provider,
      title: banner.title,
      description: banner.description || '',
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
      ageRating: '13+',
    };
  }).slice(0, 6);

  return (
    <SplashIntro>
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
          <LazySection minHeight="200px">
            <GenreCardGrid />
          </LazySection>

          {/* Continue Watching */}
          <LazySection minHeight="200px">
            <ContinueWatchingWrapper />
          </LazySection>

          {/* Dynamic Curated Sections (The primary way to display movie lists) */}
          <DynamicCuratedSections />

        </div>
      </div>
    </SplashIntro>
  );
}
