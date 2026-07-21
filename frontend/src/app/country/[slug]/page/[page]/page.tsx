import { MoviesFilterPage } from '@/features/movies/components/movies-filter-page';
import { notFound } from 'next/navigation';
import { serverApi } from '@/shared/lib/api/server';

export const revalidate = 3600; // ISR cache 1 hour

interface CountryPaginationPageProps {
    params: Promise<{ slug: string; page: string }>;
}

// Country mapping for display names
const COUNTRY_NAMES: Record<string, string> = {
    'han-quoc': 'Hàn Quốc',
    'trung-quoc': 'Trung Quốc',
    'nhat-ban': 'Nhật Bản',
    'thai-lan': 'Thái Lan',
    'au-my': 'Âu Mỹ',
    'dai-loan': 'Đài Loan',
    'hong-kong': 'Hồng Kông',
    'an-do': 'Ấn Độ',
    'anh': 'Anh',
    'phap': 'Pháp',
    'canada': 'Canada',
    'quoc-gia-khac': 'Quốc Gia Khác',
    'duc': 'Đức',
    'tay-ban-nha': 'Tây Ban Nha',
    'tho-nhi-ky': 'Thổ Nhĩ Kỳ',
    'ha-lan': 'Hà Lan',
    'indonesia': 'Indonesia',
    'nga': 'Nga',
    'mexico': 'Mexico',
    'ba-lan': 'Ba Lan',
    'uc': 'Úc',
    'thuy-dien': 'Thụy Điển',
    'malaysia': 'Malaysia',
    'brazil': 'Brazil',
    'philippines': 'Philippines',
    'bo-dao-nha': 'Bồ Đào Nha',
    'y': 'Ý',
    'dan-mach': 'Đan Mạch',
    'uae': 'UAE',
    'na-uy': 'Na Uy',
    'thuy-si': 'Thụy Sĩ',
    'chau-phi': 'Châu Phi',
    'nam-phi': 'Nam Phi',
    'ukraina': 'Ukraina',
    'a-rap-xe-ut': 'Ả Rập Xê Út',
    'viet-nam': 'Việt Nam',
};

export default async function CountryPaginationPage({ params }: CountryPaginationPageProps) {
    const { slug, page: pageStr } = await params;
    const page = parseInt(pageStr);

    // Validate country slug and page
    if (!COUNTRY_NAMES[slug] || isNaN(page) || page < 1) {
        notFound();
    }

    const { movies: movieData, totalPages: initialTotalPages, total: initialTotal } = await serverApi.filterMovies({
        countries: [slug],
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
            pageTitle={`Phim ${COUNTRY_NAMES[slug]}`}
            baseUrl={`/country/${slug}`}
            initialFilters={{
                countries: [slug], // Pre-select country
            }}
            useRoutePagination={true}
        />
    );
}

export async function generateMetadata({ params }: CountryPaginationPageProps) {
    const { slug, page: pageStr } = await params;
    const countryName = COUNTRY_NAMES[slug] || slug;

    return {
        title: `Phim ${countryName} - Trang ${pageStr} - Movie Streaming`,
        description: `Xem phim ${countryName} mới nhất, chất lượng cao, vietsub nhanh nhất (Trang ${pageStr})`,
    };
}
