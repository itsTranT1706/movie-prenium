'use client';

import React, { useState, useEffect } from 'react';
import { Save, Loader2, Hash, Image as ImageIcon, Video, Star, Clock, Search, Film, Plus } from 'lucide-react';
import { apiClient } from '@/shared/lib/api';
import { AdminTopBanner } from './banner-management-client';
import { toast } from 'sonner';
import { cn } from '@/shared/lib/utils';
import { adminButton, adminField, AdminModal } from '@/features/admin/components/admin-ui';

import { Movie } from '@/types';
import { useDebounce } from 'react-use';

interface BannerFormModalProps {
    isOpen: boolean;
    onClose: () => void;
    banner: AdminTopBanner | null;
    onSuccess: () => void;
}

export function BannerFormModal({ isOpen, onClose, banner, onSuccess }: BannerFormModalProps) {
    const [isLoading, setIsLoading] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [searchResults, setSearchResults] = useState<Movie[]>([]);
    const [isSearching, setIsSearching] = useState(false);
    const [showResults, setShowResults] = useState(false);

    const [formData, setFormData] = useState<Partial<AdminTopBanner>>({
        title: '',
        originalTitle: '',
        slug: '',
        externalId: '',
        mediaType: 'MOVIE',
        description: '',
        posterUrl: '',
        backdropUrl: '',
        logoUrl: '',
        rating: 0,
        duration: 0,
        order: 0,
        isActive: true,
        genres: [],
        episodeCurrent: '',
        quality: '',
        lang: '',
        releaseDate: ''
    });

    // Debounced search
    useDebounce(
        async () => {
            if (searchQuery.trim().length < 2) {
                setSearchResults([]);
                return;
            }

            setIsSearching(true);
            try {
                const response = await apiClient.searchMovies(searchQuery);
                if (response.success && response.data) {
                    setSearchResults(response.data?.items?.slice(0, 6) || []);
                    setShowResults(true);
                }
            } catch (error) {
                console.error('Search error:', error);
            } finally {
                setIsSearching(false);
            }
        },
        500,
        [searchQuery]
    );

    useEffect(() => {
        if (banner) {
            setFormData({
                ...banner,
                externalId: banner.externalId || '',
                slug: banner.slug || '',
                originalTitle: banner.originalTitle || '',
                description: banner.description || '',
                posterUrl: banner.posterUrl || '',
                backdropUrl: banner.backdropUrl || '',
                logoUrl: banner.logoUrl || '',
                trailerUrl: banner.trailerUrl || '',
                duration: banner.duration || 0,
                episodeCurrent: banner.episodeCurrent || '',
                quality: banner.quality || '',
                lang: banner.lang || '',
                releaseDate: banner.releaseDate ? new Date(banner.releaseDate).toISOString().split('T')[0] : ''
            });
        } else {
            setFormData({
                title: '',
                originalTitle: '',
                slug: '',
                externalId: '',
                mediaType: 'MOVIE',
                description: '',
                posterUrl: '',
                backdropUrl: '',
                logoUrl: '',
                trailerUrl: '',
                rating: 0,
                duration: 0,
                order: 0,
                isActive: true,
                genres: [],
                episodeCurrent: '',
                quality: '',
                lang: '',
                releaseDate: ''
            });
        }
        setSearchQuery('');
        setSearchResults([]);
    }, [banner, isOpen]);

    const handleSelectMovie = async (movie: Movie) => {
        if (!movie.slug) {
            toast.error('Phim này không có slug để lấy chi tiết');
            return;
        }

        setIsSearching(true); // Re-use searching state for detail fetch
        try {
            // First populate with what we have
            setFormData(prev => ({
                ...prev,
                title: movie.title,
                mediaType: movie.mediaType === 'tv' ? 'TV' : 'MOVIE',
                slug: movie.slug,
                externalId: movie.externalId || '',
                posterUrl: movie.posterUrl || '',
                backdropUrl: movie.backdropUrl || '',
            }));

            // Then fetch "consolidated" details from backend
            const response = await apiClient.getMovieDetails(movie.slug, true); // Use preview=true to avoid logging views
            
            if (response.success && response.data) {
                // The actual backend response for /movies/:slug is { movie: Movie, sources: any[] }
                // but the frontend type MovieWithSources is incorrectly defined as Movie & { sources: any[] }
                const movieData = (response.data as any).movie || response.data;

                setFormData(prev => ({
                    ...prev,
                    title: movieData.title || prev.title,
                    originalTitle: movieData.originalTitle || prev.originalTitle,
                    slug: movieData.slug || prev.slug,
                    externalId: movieData.externalId || prev.externalId,
                    mediaType: movieData.mediaType === 'tv' ? 'TV' : 'MOVIE',
                    description: movieData.description || prev.description,
                    posterUrl: movieData.posterUrl || prev.posterUrl,
                    backdropUrl: movieData.backdropUrl || prev.backdropUrl,
                    logoUrl: movieData.logoUrl || prev.logoUrl,
                    trailerUrl: movieData.trailerUrl || prev.trailerUrl || '',
                    rating: movieData.rating || prev.rating,
                    duration: movieData.duration || prev.duration,
                    genres: movieData.genres || prev.genres,
                    episodeCurrent: movieData.episodeCurrent || prev.episodeCurrent || '',
                    quality: movieData.quality || prev.quality || '',
                    lang: movieData.lang || prev.lang || '',
                    releaseDate: movieData.releaseDate ? new Date(movieData.releaseDate).toISOString().split('T')[0] : prev.releaseDate
                }));
                toast.success(`Đã tổng hợp dữ liệu chi tiết cho: ${movieData.title}`);
            } else {
                toast.info(`Đã lấy dữ liệu cơ bản cho: ${movie.title}`);
            }
        } catch (error) {
            console.error('Failed to fetch full movie details:', error);
            toast.warning('Không thể lấy thêm chi tiết, sử dụng dữ liệu cơ bản.');
        } finally {
            setIsSearching(false);
            setSearchQuery('');
            setShowResults(false);
        }
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        const { name, value, type } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: type === 'number' ? parseFloat(value) : value
        }));
    };

    const handleCheckboxChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, checked } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: checked
        }));
    };

    const handleGenresChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const value = e.target.value;
        setFormData(prev => ({
            ...prev,
            genres: value.split(',').map(g => g.trim()).filter(Boolean)
        }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);

        try {
            const endpoint = banner ? `/top-banners/${banner.id}` : '/top-banners';
            const method = banner ? 'PUT' : 'POST';
            
            const response = await apiClient.request(endpoint, {
                method,
                body: JSON.stringify(formData)
            });

            if (response.success) {
                toast.success(banner ? 'Cập nhật banner thành công' : 'Thêm banner thành công');
                onSuccess();
            } else {
                toast.error('Lỗi: ' + response.error);
            }
        } catch (error) {
            console.error('Submit error:', error);
            toast.error('Đã xảy ra lỗi không xác định');
        } finally {
            setIsLoading(false);
        }
    };

    if (!isOpen) return null;

    const inputClass = adminField.input;
    const monoInput = cn(adminField.input, 'font-admin-mono tabular-nums');

    return (
        <AdminModal
            open={isOpen}
            onClose={onClose}
            size="xl"
            title={banner ? 'Sửa banner' : 'Thêm banner'}
            description="Thông tin của phim hiển thị ở banner đầu trang chủ."
            footer={
                <>
                    <button type="button" onClick={onClose} className={adminButton.ghost}>
                        Huỷ
                    </button>
                    <button type="submit" form="banner-form" disabled={isLoading} className={adminButton.primary}>
                        {isLoading
                            ? <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.5} />
                            : <Save className="w-4 h-4" strokeWidth={1.5} />}
                        <span>{banner ? 'Lưu thay đổi' : 'Tạo banner'}</span>
                    </button>
                </>
            }
        >
            <form id="banner-form" onSubmit={handleSubmit}>
                {/* Movie Search & Auto-fill Section */}
                {!banner && (
                    <div className="mb-6 relative z-20">
                        <label className={adminField.label} htmlFor="banner-search">
                            Tìm phim để điền sẵn thông tin
                        </label>
                        <div className="relative">
                            <div className="absolute left-3 top-1/2 -translate-y-1/2 text-admin-muted pointer-events-none">
                                {isSearching
                                    ? <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.5} />
                                    : <Search className="w-4 h-4" strokeWidth={1.5} />}
                            </div>
                            <input
                                id="banner-search"
                                type="text"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                onFocus={() => searchQuery.length >= 2 && setShowResults(true)}
                                placeholder="Ví dụ: Iron Man"
                                className={cn(adminField.input, 'pl-9')}
                            />

                            {/* Search Results Dropdown */}
                            {showResults && searchResults.length > 0 && (
                                <>
                                    <div
                                        className="fixed inset-0 z-[-1]"
                                        onClick={() => setShowResults(false)}
                                    />
                                    <div className="absolute top-full left-0 right-0 mt-2 bg-admin-raised border border-admin-line rounded-xl shadow-[0_12px_32px_rgba(0,0,0,0.45)] overflow-hidden z-30 admin-rise-in">
                                        <div className="max-h-80 overflow-y-auto custom-scrollbar p-1">
                                            {searchResults.map((movie) => (
                                                <button
                                                    key={movie.id}
                                                    type="button"
                                                    onClick={() => handleSelectMovie(movie)}
                                                    className="w-full flex items-center gap-3 p-2 rounded-lg hover:bg-admin-card transition-colors duration-150 ease-admin text-left"
                                                >
                                                    <div className="w-9 h-12 rounded-md overflow-hidden bg-admin-card flex-shrink-0 border border-admin-line">
                                                        {movie.posterUrl ? (
                                                            <img src={movie.posterUrl} alt="" className="w-full h-full object-cover" />
                                                        ) : (
                                                            <div className="w-full h-full flex items-center justify-center">
                                                                <Film className="w-4 h-4 text-admin-muted" strokeWidth={1.5} />
                                                            </div>
                                                        )}
                                                    </div>
                                                    <div className="flex-1 min-w-0">
                                                        <p className="text-sm text-admin-text truncate">{movie.title}</p>
                                                        <p className="mt-0.5 text-xs text-admin-muted">
                                                            {movie.mediaType === 'tv' ? 'Phim bộ' : 'Phim lẻ'}
                                                            {movie.releaseDate && (
                                                                <span className="font-admin-mono tabular-nums"> · {movie.releaseDate.split('-')[0]}</span>
                                                            )}
                                                        </p>
                                                    </div>
                                                    <Plus className="w-4 h-4 text-admin-muted" strokeWidth={1.5} />
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                </>
                            )}
                        </div>
                    </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">
                    {/* Basic Info */}
                    <div className="space-y-6">
                        <fieldset className="space-y-4">
                            <legend className="text-sm text-admin-text mb-4">Thông tin cơ bản</legend>

                            <div>
                                <label className={adminField.label}>Tên phim</label>
                                <input
                                    required
                                    name="title"
                                    value={formData.title}
                                    onChange={handleChange}
                                    className={inputClass}
                                    placeholder="Ví dụ: Người lạ trong thành phố"
                                />
                            </div>

                            <div>
                                <label className={adminField.label}>Tên gốc</label>
                                <input
                                    name="originalTitle"
                                    value={formData.originalTitle ?? ''}
                                    onChange={handleChange}
                                    className={inputClass}
                                    placeholder="Ví dụ: Stranger in the City"
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className={adminField.label}>Loại</label>
                                    <select
                                        name="mediaType"
                                        value={formData.mediaType}
                                        onChange={handleChange}
                                        className={adminField.select}
                                    >
                                        <option value="MOVIE">Phim lẻ</option>
                                        <option value="TV">Phim bộ</option>
                                    </select>
                                </div>
                                <div>
                                    <label className={adminField.label}>Thứ tự</label>
                                    <input
                                        type="number"
                                        name="order"
                                        value={formData.order}
                                        onChange={handleChange}
                                        className={monoInput}
                                    />
                                </div>
                            </div>
                        </fieldset>

                        <fieldset className="space-y-4">
                            <legend className="text-sm text-admin-text mb-4">Định danh và thông số</legend>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className={cn(adminField.label, 'flex items-center gap-1.5')}>
                                        <Hash className="w-3.5 h-3.5 text-admin-muted" strokeWidth={1.5} /> Slug KKPhim
                                    </label>
                                    <input
                                        name="slug"
                                        value={formData.slug ?? ''}
                                        onChange={handleChange}
                                        className={monoInput}
                                        placeholder="nguoi-la-truyen"
                                    />
                                </div>
                                <div>
                                    <label className={adminField.label}>TMDB ID</label>
                                    <input
                                        name="externalId"
                                        value={formData.externalId ?? ''}
                                        onChange={handleChange}
                                        className={monoInput}
                                        placeholder="10293"
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className={cn(adminField.label, 'flex items-center gap-1.5')}>
                                        <Star className="w-3.5 h-3.5 text-admin-muted" strokeWidth={1.5} /> Điểm IMDb/TMDB
                                    </label>
                                    <input
                                        type="number"
                                        step="0.1"
                                        name="rating"
                                        value={formData.rating ?? 0}
                                        onChange={handleChange}
                                        className={monoInput}
                                    />
                                </div>
                                <div>
                                    <label className={cn(adminField.label, 'flex items-center gap-1.5')}>
                                        <Clock className="w-3.5 h-3.5 text-admin-muted" strokeWidth={1.5} /> Thời lượng (phút)
                                    </label>
                                    <input
                                        type="number"
                                        name="duration"
                                        value={formData.duration ?? 0}
                                        onChange={handleChange}
                                        className={monoInput}
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className={adminField.label}>Tập hiện tại</label>
                                    <input
                                        name="episodeCurrent"
                                        value={formData.episodeCurrent ?? ''}
                                        onChange={handleChange}
                                        className={inputClass}
                                        placeholder="Tập 12, Hoàn tất"
                                    />
                                </div>
                                <div>
                                    <label className={adminField.label}>Chất lượng</label>
                                    <input
                                        name="quality"
                                        value={formData.quality ?? ''}
                                        onChange={handleChange}
                                        className={inputClass}
                                        placeholder="FHD, HD, CAM"
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className={adminField.label}>Ngôn ngữ</label>
                                    <input
                                        name="lang"
                                        value={formData.lang ?? ''}
                                        onChange={handleChange}
                                        className={inputClass}
                                        placeholder="Vietsub, Lồng tiếng"
                                    />
                                </div>
                                <div>
                                    <label className={adminField.label}>Năm phát hành</label>
                                    <input
                                        type="text"
                                        name="releaseDate"
                                        value={formData.releaseDate ?? ''}
                                        onChange={handleChange}
                                        className={monoInput}
                                        placeholder="2024"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className={adminField.label}>Thể loại</label>
                                <input
                                    value={formData.genres?.join(', ')}
                                    onChange={handleGenresChange}
                                    className={inputClass}
                                    placeholder="Hành động, Viễn tưởng, Kịch tính"
                                />
                                <p className={adminField.hint}>Ngăn cách bằng dấu phẩy.</p>
                            </div>
                        </fieldset>
                    </div>

                    {/* Assets & Visuals */}
                    <div className="space-y-6">
                        <fieldset className="space-y-4">
                            <legend className="text-sm text-admin-text mb-4">Hình ảnh và video</legend>

                            {/* Backdrop preview: the image is the content */}
                            <div className="aspect-video rounded-xl overflow-hidden bg-admin-raised border border-admin-line">
                                {formData.backdropUrl ? (
                                    <img src={formData.backdropUrl} alt="" className="w-full h-full object-cover" />
                                ) : (
                                    <div className="w-full h-full flex items-center justify-center gap-2 text-sm text-admin-muted">
                                        <ImageIcon className="w-4 h-4" strokeWidth={1.5} />
                                        Chưa có ảnh nền
                                    </div>
                                )}
                            </div>

                            <div>
                                <label className={adminField.label}>Ảnh nền (backdrop URL)</label>
                                <input
                                    name="backdropUrl"
                                    value={formData.backdropUrl ?? ''}
                                    onChange={handleChange}
                                    className={monoInput}
                                />
                            </div>

                            <div>
                                <label className={adminField.label}>Poster URL</label>
                                <input
                                    name="posterUrl"
                                    value={formData.posterUrl ?? ''}
                                    onChange={handleChange}
                                    className={monoInput}
                                />
                            </div>

                            <div>
                                <label className={adminField.label}>Logo URL (PNG)</label>
                                <input
                                    name="logoUrl"
                                    value={formData.logoUrl ?? ''}
                                    onChange={handleChange}
                                    className={monoInput}
                                />
                            </div>

                            <div>
                                <label className={cn(adminField.label, 'flex items-center gap-1.5')}>
                                    <Video className="w-3.5 h-3.5 text-admin-muted" strokeWidth={1.5} /> Trailer (YouTube URL)
                                </label>
                                <input
                                    name="trailerUrl"
                                    value={formData.trailerUrl ?? ''}
                                    onChange={handleChange}
                                    className={monoInput}
                                />
                            </div>
                        </fieldset>

                        <div>
                            <label className={adminField.label}>Mô tả ngắn</label>
                            <textarea
                                name="description"
                                value={formData.description ?? ''}
                                onChange={handleChange}
                                rows={4}
                                className={adminField.textarea}
                                placeholder="Tóm tắt nội dung phim"
                            />
                        </div>

                        <label className="flex items-center justify-between gap-4 px-4 h-12 bg-admin-raised border border-admin-line rounded-xl cursor-pointer">
                            <span className="text-sm text-admin-text">Hiển thị trên trang chủ</span>
                            <span className="relative w-9 h-5 shrink-0">
                                <input
                                    type="checkbox"
                                    name="isActive"
                                    checked={formData.isActive}
                                    onChange={handleCheckboxChange}
                                    className="sr-only peer"
                                />
                                <span className={cn(
                                    'absolute inset-0 rounded-full transition-colors duration-150 ease-admin peer-focus-visible:ring-1 peer-focus-visible:ring-admin-secondary',
                                    formData.isActive ? 'bg-admin-accent' : 'bg-[#3a3a3d]'
                                )} />
                                <span className={cn(
                                    'absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full transition-transform duration-150 ease-admin',
                                    formData.isActive ? 'translate-x-4' : 'translate-x-0'
                                )} />
                            </span>
                        </label>
                    </div>
                </div>
            </form>
        </AdminModal>
    );
}
