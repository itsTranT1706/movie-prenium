import { serverApi } from '@/shared/lib/api/server';
import { StageSpotlight, MovieCard } from '@/shared/components/ui';
import { SimplePagination } from '@/features/movies';
import { notFound } from 'next/navigation';
import { ageLabel } from '@/shared/lib/film-info';

interface CuratedListPageProps {
    params: Promise<{ listKey: string }>;
    searchParams: Promise<{ page?: string }>;
}

export default async function CuratedListPage({ params, searchParams }: CuratedListPageProps) {
    const { listKey } = await params;
    const { page } = await searchParams;
    const currentPage = page ? parseInt(page, 10) : 1;
    const limit = 18; // 18 items per page for desktop grid

    try {
        // Fetch curated lists to get the title
        const lists = await serverApi.getCuratedLists();
        const currentList = lists.find((l) => l.key === listKey);

        if (!currentList) {
            notFound();
        }

        // Fetch paginated movies
        const { movies, total } = await serverApi.getCuratedMovies(listKey, true, limit, currentPage);
        const totalPages = Math.ceil(total / limit);

        // Map to expected UI format
        const mappedMovies = movies.map((movie: any, index: number) => ({
            id: movie.id,
            externalId: movie.externalId,
            slug: movie.slug,
            provider: movie.provider,
            title: movie.title,
            subtitle: movie.originalTitle,
            backdropUrl: movie.backdropUrl || movie.posterUrl || '',
            posterUrl: movie.posterUrl || movie.backdropUrl || '',
            logoUrl: movie.logoUrl,
            trailerUrl: movie.trailerUrl || '',
            rating: movie.rating || 0,
            year: movie.releaseDate ? new Date(movie.releaseDate).getFullYear() : new Date().getFullYear(),
            description: movie.description || '',
            genres: movie.genres || [],
            ageRating: ageLabel(movie, 'T13'),
            duration: movie.duration, // MovieCard handles duration formatting
            rank: index + 1,
            hasComingSoonBadge: currentList.layoutType === 'UPCOMING',
            lang: movie.lang || 'Vietsub',
            episodeCurrent: movie.episodeCurrent,
            isExclusive: movie.isExclusive,
            info: movie.info,
            quality: movie.quality || 'HD',
        }));

        return (
            <div className="min-h-screen bg-[#0a0a0a] pt-16 lg:pt-20 relative overflow-hidden">
                <StageSpotlight color="green" intensity="high" />

                <div className="px-4 sm:px-6 lg:px-8 py-6 lg:py-8 max-w-[2000px] mx-auto relative z-10">
                    {/* Header */}
                    <div className="mb-8 pb-6 border-b border-white/10">
                        <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-white mb-3">
                            {currentList.title || `Danh sách ${listKey}`}
                        </h1>
                        <div className="flex items-center gap-2 text-sm text-gray-400">
                            <span className="font-medium text-white">{total}</span>
                            <span>phim</span>
                            {totalPages > 1 && (
                                <>
                                    <span className="text-gray-600">•</span>
                                    <span>Trang {currentPage} / {totalPages}</span>
                                </>
                            )}
                        </div>
                    </div>

                    {/* Movies Grid */}
                    {mappedMovies.length > 0 ? (
                        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-7 min-[112.5rem]:grid-cols-8 gap-2 lg:gap-4">
                            {mappedMovies.map((movie: any, index: number) => (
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
                        <div className="flex flex-col items-center justify-center py-20 text-center">
                            <p className="text-xl text-gray-400 mb-2">Không tìm thấy phim</p>
                        </div>
                    )}

                    {/* Pagination */}
                    {totalPages > 1 && (
                        <div className="mt-12">
                            <SimplePagination
                                currentPage={currentPage}
                                totalPages={totalPages}
                                baseUrl={`/movies/curated/${listKey}`}
                            />
                        </div>
                    )}
                </div>
            </div>
        );
    } catch (error) {
        console.error(`Failed to fetch curated list ${listKey}:`, error);
        notFound();
    }
}


export async function generateMetadata({ params }: CuratedListPageProps) {
    const { listKey } = await params;
    return {
        title: `Danh sách ${listKey} - Phê Phim`,
        description: `Khám phá danh sách tuyển chọn ${listKey} trên Phê Phim`,
    };
}
