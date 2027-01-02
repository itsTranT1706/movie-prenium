import { serverApi } from '@/shared/lib/api/server';
import MovieCard, { type Movie as CardMovie } from '@/shared/components/ui/movie-card';
import { SimplePagination } from '@/features/movies/components/simple-pagination';

// Rendered per request, for PRO/ADMIN sessions only.
export const dynamic = 'force-dynamic';

export const metadata = {
    title: 'Phim đặc quyền',
    description: 'Phim do PhePhim tự lưu trữ, chất lượng cao, không quảng cáo.',
};

export default async function ExclusivePage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
    const requested = Number((await searchParams).page);
    const { movies, totalPages, page } = await serverApi.getExclusiveMovies(Number.isInteger(requested) && requested > 0 ? requested : 1);

    return (
        <main className="min-h-screen bg-[#0a0a0a] px-4 md:px-12 pt-8 lg:pt-28 pb-32">
            <h1 className="text-2xl md:text-3xl font-black text-white">Phim đặc quyền</h1>
            <p className="mt-2 mb-8 text-sm text-gray-400">Phim do PhePhim tự lưu trữ, chất lượng cao, không quảng cáo.</p>

            {movies.length ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 2xl:grid-cols-7 min-[112.5rem]:grid-cols-8 gap-3 md:gap-4">
                    {movies.map((movie, index) => <MovieCard key={movie.id} movie={movie as unknown as CardMovie} priority={index < 6} />)}
                </div>
            ) : (
                <p className="py-24 text-center text-gray-400">Chưa có phim đặc quyền nào.</p>
            )}

            {totalPages > 1 && <SimplePagination currentPage={page} totalPages={totalPages} baseUrl="/exclusive" />}
        </main>
    );
}
