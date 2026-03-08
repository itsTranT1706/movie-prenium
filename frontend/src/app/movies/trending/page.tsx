import { MoviesFilterPage } from '@/features/movies';
import { serverApi } from '@/shared/lib/api/server';


// Force dynamic rendering for this page
export const dynamic = 'force-dynamic';

export default async function TrendingPage() {
    let trendingMovies: any[] = [];

    try {
        // Fetch popular movies as a proxy for trending on KKPhim
        trendingMovies = await serverApi.getPopularMovies(1);
    } catch (error) {
        console.error('Failed to fetch trending movies:', error);
    }

    return (
        <MoviesFilterPage
            initialMovies={trendingMovies}
            pageTitle="Phim Trending Tuần Này"
            showTrendingBadge={true}
            enablePagination={false}
        />
    );
}

export const metadata = {
    title: 'Phim Trending Tốt Nhất - Movie Streaming',
    description: 'Danh sách các bộ phim đang được xem nhiều nhất tuần này',
};
