export interface FilterState {
    search: string;
    genres: string[];
    countries: string[];
    yearRange: [number, number];
    languages: string[];
    type?: string;
    sort?: string;
    rating?: string;
    year?: number; // Single year selection if preferred
}

export const MOVIE_TYPES = [
    { name: 'Phim lẻ', slug: 'phim-le' },
    { name: 'Phim bộ', slug: 'phim-bo' },
    { name: 'Phim chiếu rạp', slug: 'phim-chieu-rap' },
    { name: 'Tv shows', slug: 'tv-shows' },
    { name: 'Vietsub', slug: 'phim-vietsub' },
    { name: 'Thuyết minh', slug: 'phim-thuyet-minh' },
    { name: 'Lồng tiếng', slug: 'phim-long-tieng' },
    { name: 'Hoạt hình', slug: 'hoat-hinh' },
];

export const LANGUAGES = [
    { name: 'Vietsub', slug: 'vietsub' },
    { name: 'Thuyết Minh', slug: 'thuyet-minh' },
    { name: 'Lồng Tiếng', slug: 'long-tieng' },  
]

const CURRENT_YEAR = new Date().getFullYear();
export const YEARS = Array.from({ length: CURRENT_YEAR - 2000 + 1 }, (_, i) => CURRENT_YEAR - i);

export const GENRES = [
    { name: 'Hành Động', slug: 'hanh-dong' },
    { name: 'Cổ Trang', slug: 'co-trang' },
    { name: 'Chiến Tranh', slug: 'chien-tranh' },
    { name: 'Viễn Tưởng', slug: 'vien-tuong' },
    { name: 'Kinh Dị', slug: 'kinh-di' },
    { name: 'Tài Liệu', slug: 'tai-lieu' },
    { name: 'Bí Ẩn', slug: 'bi-an' },
    { name: 'Tình Cảm', slug: 'tinh-cam' },
    { name: 'Tâm Lý', slug: 'tam-ly' },
    { name: 'Thể Thao', slug: 'the-thao' },
    { name: 'Phiêu Lưu', slug: 'phieu-luu' },
    { name: 'Âm Nhạc', slug: 'am-nhac' },
    { name: 'Gia Đình', slug: 'gia-dinh' },
    { name: 'Học Đường', slug: 'hoc-duong' },
    { name: 'Hài Hước', slug: 'hai-huoc' },
    { name: 'Hình Sự', slug: 'hinh-su' },
    { name: 'Võ Thuật', slug: 'vo-thuat' },
    { name: 'Khoa Học', slug: 'khoa-hoc' },
    { name: 'Thần Thoại', slug: 'than-thoai' },
    { name: 'Chính Kịch', slug: 'chinh-kich' },
    { name: 'Kinh Điển', slug: 'kinh-dien' },
    { name: 'Phim ngắn', slug: 'phim-ngan' },
];

export const COUNTRIES = [
    { name: 'Hàn Quốc', slug: 'han-quoc' },
    { name: 'Trung Quốc', slug: 'trung-quoc' },
    { name: 'Nhật Bản', slug: 'nhat-ban' },
    { name: 'Thái Lan', slug: 'thai-lan' },
    { name: 'Âu Mỹ', slug: 'au-my' },
    { name: 'Đài Loan', slug: 'dai-loan' },
    { name: 'Hồng Kông', slug: 'hong-kong' },
    { name: 'Ấn Độ', slug: 'an-do' },
    { name: 'Anh', slug: 'anh' },
    { name: 'Pháp', slug: 'phap' },
    { name: 'Canada', slug: 'canada' },
    { name: 'Quốc Gia Khác', slug: 'quoc-gia-khac' },
    { name: 'Đức', slug: 'duc' },
    { name: 'Tây Ban Nha', slug: 'tay-ban-nha' },
    { name: 'Thổ Nhĩ Kỳ', slug: 'tho-nhi-ky' },
    { name: 'Hà Lan', slug: 'ha-lan' },
    { name: 'Indonesia', slug: 'indonesia' },
    { name: 'Nga', slug: 'nga' },
    { name: 'Mexico', slug: 'mexico' },
    { name: 'Ba Lan', slug: 'ba-lan' },
    { name: 'Úc', slug: 'uc' },
    { name: 'Thụy Điển', slug: 'thuy-dien' },
    { name: 'Malaysia', slug: 'malaysia' },
    { name: 'Brazil', slug: 'brazil' },
    { name: 'Philippines', slug: 'philippines' },
    { name: 'Việt Nam', slug: 'viet-nam' },
];


export const FILTER_DEFAULTS = {
    YEAR_FROM: 1990,
    YEAR_TO: new Date().getFullYear(),
    PAGE_LIMIT: 18,
};

export function hasActiveFilters(filters: FilterState): boolean {
    return (
        (filters.search !== undefined && filters.search !== '') ||
        filters.genres.length > 0 ||
        filters.countries.length > 0 ||
        filters.languages.length > 0 ||
        filters.type !== undefined ||
        filters.sort !== undefined ||
        filters.rating !== undefined ||
        filters.year !== undefined ||
        filters.yearRange[0] !== FILTER_DEFAULTS.YEAR_FROM ||
        filters.yearRange[1] !== FILTER_DEFAULTS.YEAR_TO
    );
}

export function countActiveFilters(filters: FilterState): number {
    return (
        (filters.search ? 1 : 0) +
        filters.genres.length +
        filters.countries.length +
        filters.languages.length +
        (filters.type ? 1 : 0) +
        (filters.sort ? 1 : 0) +
        (filters.rating ? 1 : 0) +
        (filters.year ? 1 : 0) +
        (filters.yearRange[0] !== FILTER_DEFAULTS.YEAR_FROM ||
            filters.yearRange[1] !== FILTER_DEFAULTS.YEAR_TO ? 1 : 0)
    );
}

export function isUsingOnlyInitialFilters(
    filters: FilterState,
    initialFilters: Partial<FilterState>,
    initialSearchQuery?: string
): boolean {
    return (
        filters.search === (initialSearchQuery || '') &&
        JSON.stringify(filters.genres) === JSON.stringify(initialFilters.genres || []) &&
        JSON.stringify(filters.countries) === JSON.stringify(initialFilters.countries || []) &&
        filters.yearRange[0] === (initialFilters.yearRange?.[0] || FILTER_DEFAULTS.YEAR_FROM) &&
        filters.yearRange[1] === (initialFilters.yearRange?.[1] || FILTER_DEFAULTS.YEAR_TO) &&
        JSON.stringify(filters.languages) === JSON.stringify(initialFilters.languages || []) &&
        filters.sort === (initialFilters.sort || undefined) &&
        filters.rating === (initialFilters.rating || undefined) &&
        filters.type === (initialFilters.type || undefined)
    );
}
