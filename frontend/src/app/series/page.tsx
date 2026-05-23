import { NavigationLink, AnimatedShapeCard, StageSpotlight } from '@/shared/components/ui';
import { serverApi } from '@/shared/lib/api/server';
import { MoviesGrid } from '@/features/movies';
import { SeriesHeroCarousel } from '@/features/movies/components/series-hero-carousel';

// Force dynamic rendering for this page
export const dynamic = 'force-dynamic';

// Series types configuration with cinematic descriptions and gradients for mobile cards
const SERIES_TYPES = [
    {
        slug: 'phim-bo',
        name: 'Phim Bộ',
        description: 'Bật mode cày xuyên đêm! Khám phá ngay kho KDrama và series truyền hình gây nghiện nhất từ khắp thế giới.',
        iconName: 'Tv' as const,
        gradient: 'from-red-600 to-rose-700'
    },
    {
        slug: 'phim-le',
        name: 'Phim Lẻ',
        description: 'Mang rạp chiếu về tận giường! Thưởng thức ngay các bom tấn hành động và siêu phẩm điện ảnh không thể rời mắt.',
        iconName: 'Film' as const,
        gradient: 'from-blue-600 to-indigo-700'
    },
    {
        slug: 'tv-shows',
        name: 'TV Shows',
        description: 'Xả stress cực đã! Bắt trend tức thì với các game show, talk show và chương trình truyền hình thực tế hot nhất.',
        iconName: 'Play' as const,
        gradient: 'from-amber-500 to-orange-600'
    },
    {
        slug: 'hoat-hinh',
        name: 'Hoạt Hình',
        description: 'Đắm chìm vào thế giới kỳ diệu! Mở xem ngay các siêu phẩm Anime và hoạt hình đỉnh cao từ những studio huyền thoại.',
        iconName: 'Sparkles' as const,
        gradient: 'from-purple-600 to-pink-600'
    },
];

export default async function SeriesPage() {
    // Fetch featured movies for each type to use as backdrops
    let categoriesWithData: any[] = [];
    let initialSeriesMovies: any[] = [];

    try {
        // Fetch all categories in parallel with optimized limits
        const results = await Promise.all(
            SERIES_TYPES.map(async (type) => {
                // Fetch 16 movies for Phim Bo (grid), 5 for others (backdrops/buffer)
                const limit = type.slug === 'phim-bo' ? 16 : 5;
                const { movies } = await serverApi.getMoviesByType(type.slug, 1, limit);
                const firstMovie = movies[0];

                // Fetch full details for the first movie to ensure trailerUrl is present
                let featuredMovie = null;
                if (firstMovie) {
                    try {
                        const identifier = firstMovie.slug || firstMovie.externalId || firstMovie.id;
                        const details = await serverApi.getMovieDetails(identifier);
                        featuredMovie = {
                            backdropUrl: details?.backdropUrl || firstMovie.backdropUrl,
                            title: details?.title || firstMovie.title,
                            trailerUrl: details?.trailerUrl || firstMovie.trailerUrl
                        };
                    } catch (e) {
                        featuredMovie = {
                            backdropUrl: firstMovie.backdropUrl,
                            title: firstMovie.title,
                            trailerUrl: firstMovie.trailerUrl
                        };
                    }
                }

                return {
                    ...type,
                    featuredMovie,
                    allMovies: movies || []
                };
            })
        );
        categoriesWithData = results;

        // Use the first category's movies for the grid below (already limited to 16 from server)
        initialSeriesMovies = results.find(r => r.slug === 'phim-bo')?.allMovies || [];
    } catch (error) {
        console.error('Failed to fetch series categories:', error);
    }

    return (
        <main className="min-h-screen bg-[#0a0a0a] pb-10 relative overflow-hidden">
            <StageSpotlight color="emerald" intensity="medium" />
            {/* Desktop: Hero Carousel */}
            <section className="hidden lg:block mb-8">
                <SeriesHeroCarousel categories={categoriesWithData} />
            </section>

            {/* Mobile: 4 Static Category Cards (Ban đầu) */}
            <section className="lg:hidden px-4 pt-24 pb-8 mb-4">
                <div className="grid grid-cols-2 gap-4">
                    {categoriesWithData.map((category, index) => (
                        <AnimatedShapeCard
                            key={category.slug}
                            href={`/series/${category.slug}`}
                            iconName={category.iconName}
                            title={category.name}
                            description={category.description}
                            gradient={category.gradient}
                            index={index}
                        />
                    ))}
                </div>
            </section>

            <div className="container relative z-10 px-4 md:px-6">
                {/* Featured Series Rows */}
                <div className="space-y-16">
                    {/* Phim Bộ Section */}
                    <div className="mb-6">
                        <div className="flex items-center justify-between mb-4">
                            <h2 className="text-xl lg:text-3xl font-bold text-white tracking-tight">
                                Phim Bộ Mới Nhất
                            </h2>
                            <NavigationLink
                                href="/series/phim-bo"
                                className="text-sm font-semibold text-gray-400 hover:text-white transition-colors bg-white/5 px-4 py-2 rounded-full hover:bg-white/10"
                                loadingType="fade"
                            >
                                Xem tất cả
                            </NavigationLink>
                        </div>
                        <MoviesGrid initialMovies={initialSeriesMovies} />
                    </div>

                    {/* Additional rows could be added here for other categories */}
                </div>
            </div>
        </main>
    );
}

export const metadata = {
    title: 'Series & TV Shows - Movie Streaming',
    description: 'Xem phim bộ, phim lẻ, TV shows và hoạt hình mới nhất, chất lượng cao',
};
