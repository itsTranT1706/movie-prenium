import { MoviesFilterPage } from '@/features/movies/components/movies-filter-page';
import { notFound } from 'next/navigation';
import { serverApi } from '@/shared/lib/api/server';

export const revalidate = 3600; // ISR cache 1 hour

interface GenrePaginationPageProps {
    params: Promise<{ slug: string; page: string }>;
}

// Genre mapping for display names
const GENRE_NAMES: Record<string, string> = {
    'hanh-dong': 'Hành Động',
    'co-trang': 'Cổ Trang',
    'chien-tranh': 'Chiến Tranh',
    'vien-tuong': 'Viễn Tưởng',
    'kinh-di': 'Kinh Dị',
    'tai-lieu': 'Tài Liệu',
    'bi-an': 'Bí Ẩn',
    'tinh-cam': 'Tình Cảm',
    'tam-ly': 'Tâm Lý',
    'the-thao': 'Thể Thao',
    'phieu-luu': 'Phiêu Lưu',
    'am-nhac': 'Âm Nhạc',
    'gia-dinh': 'Gia Đình',
    'hoc-duong': 'Học Đường',
    'hai-huoc': 'Hài Hước',
    'hinh-su': 'Hình Sự',
    'vo-thuat': 'Võ Thuật',
    'khoa-hoc': 'Khoa Học',
    'than-thoai': 'Thần Thoại',
    'chinh-kich': 'Chính Kịch',
    'kinh-dien': 'Kinh Điển',
};

export default async function GenrePaginationPage({ params }: GenrePaginationPageProps) {
    const { slug, page: pageStr } = await params;
    const page = parseInt(pageStr);

    // Validate genre slug and page
    if (!GENRE_NAMES[slug] || isNaN(page) || page < 1) {
        notFound();
    }

    const { movies: movieData, totalPages: initialTotalPages, total: initialTotal } = await serverApi.filterMovies({
        genres: [slug],
        page,
        limit: 18,
    });

    const movies = movieData.map((movie) => ({
        id: movie.id,
        externalId: movie.externalId,
        slug: movie.slug,
        title: movie.title,
        posterUrl: movie.posterUrl || '',
        backdropUrl: movie.backdropUrl,
        trailerUrl: movie.trailerUrl,
        rating: movie.rating || 0,
        year: movie.releaseDate ? new Date(movie.releaseDate).getFullYear() : new Date().getFullYear(),
        quality: movie.quality || 'HD',
        genres: movie.genres || [],
        duration: movie.duration,
        mediaType: movie.mediaType || 'movie',
        lang: movie.lang,
        episodeCurrent: movie.episodeCurrent,
    }));

    return (
        <MoviesFilterPage
            initialMovies={movies as any}
            initialPage={page}
            initialTotalPages={initialTotalPages}
            initialTotal={initialTotal}
            pageTitle={`Phim ${GENRE_NAMES[slug]}`}
            baseUrl={`/genre/${slug}`}
            initialFilters={{
                genres: [slug], // Pre-select genre
            }}
            spotlightColor="purple"
            useRoutePagination={true}
        />
    );
}

export async function generateMetadata({ params }: GenrePaginationPageProps) {
    const { slug, page: pageStr } = await params;
    const genreName = GENRE_NAMES[slug] || slug;

    return {
        title: `Phim ${genreName} - Trang ${pageStr} - Movie Streaming`,
        description: `Xem phim ${genreName} mới nhất, chất lượng cao, vietsub nhanh nhất (Trang ${pageStr})`,
    };
}
