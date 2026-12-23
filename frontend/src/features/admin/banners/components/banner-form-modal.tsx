'use client';

import React, { useState, useEffect } from 'react';
import { Save, Loader2, Hash, Image as ImageIcon, Video, Star, Clock, Search, Film, Plus } from 'lucide-react';
import { apiClient } from '@/shared/lib/api';
import { AdminTopBanner } from './banner-management-client';
import { toast } from 'sonner';
import { cn } from '@/shared/lib/utils';
import { AdminModal } from '@/features/admin/components/admin-ui';
import { Button } from '@/features/admin/ui/button';
import { Input } from '@/features/admin/ui/input';
import { Textarea } from '@/features/admin/ui/textarea';
import { Switch } from '@/features/admin/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/features/admin/ui/select';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/features/admin/ui/input-group';
import {
    Field,
    FieldDescription,
    FieldGroup,
    FieldLabel,
    FieldLegend,
    FieldSet,
} from '@/features/admin/ui/field';

const MEDIA_TYPE_ITEMS = [
    { value: 'MOVIE', label: 'Phim lẻ' },
    { value: 'TV', label: 'Phim bộ' },
];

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

    const mono = 'font-admin-mono tabular-nums';

    return (
        <AdminModal
            open={isOpen}
            onClose={onClose}
            size="xl"
            title={banner ? 'Sửa banner' : 'Thêm banner'}
            description="Thông tin của phim hiển thị ở banner đầu trang chủ."
            footer={
                <>
                    <Button type="button" variant="outline" onClick={onClose}>
                        Huỷ
                    </Button>
                    <Button type="submit" form="banner-form" disabled={isLoading}>
                        {isLoading ? <Loader2 className="animate-spin" /> : <Save />}
                        {banner ? 'Lưu thay đổi' : 'Tạo banner'}
                    </Button>
                </>
            }
        >
            <form id="banner-form" onSubmit={handleSubmit}>
                {/* Movie Search & Auto-fill Section */}
                {!banner && (
                    <Field className="relative z-20 mb-6">
                        <FieldLabel htmlFor="banner-search">Tìm phim để điền sẵn thông tin</FieldLabel>
                        <div className="relative">
                            <InputGroup>
                                <InputGroupAddon>
                                    {isSearching ? <Loader2 className="animate-spin" /> : <Search />}
                                </InputGroupAddon>
                                <InputGroupInput
                                    id="banner-search"
                                    type="text"
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    onFocus={() => searchQuery.length >= 2 && setShowResults(true)}
                                    placeholder="Ví dụ: Iron Man"
                                />
                            </InputGroup>

                            {/* Search Results Dropdown */}
                            {showResults && searchResults.length > 0 && (
                                <>
                                    <div
                                        className="fixed inset-0 z-[-1]"
                                        onClick={() => setShowResults(false)}
                                    />
                                    <div className="absolute top-full right-0 left-0 z-30 mt-2 overflow-hidden rounded-lg bg-ad-popover text-ad-popover-foreground shadow-md ring-1 ring-ad-foreground/10">
                                        <div className="custom-scrollbar max-h-80 overflow-y-auto p-1">
                                            {searchResults.map((movie) => (
                                                <button
                                                    key={movie.id}
                                                    type="button"
                                                    onClick={() => handleSelectMovie(movie)}
                                                    className="flex w-full items-center gap-3 rounded-md p-2 text-left transition-colors hover:bg-ad-accent"
                                                >
                                                    <div className="h-12 w-9 flex-shrink-0 overflow-hidden rounded-md bg-ad-muted ring-1 ring-ad-foreground/10">
                                                        {movie.posterUrl ? (
                                                            <img src={movie.posterUrl} alt="" className="h-full w-full object-cover" />
                                                        ) : (
                                                            <div className="flex h-full w-full items-center justify-center">
                                                                <Film className="size-4 text-ad-muted-foreground" />
                                                            </div>
                                                        )}
                                                    </div>
                                                    <div className="min-w-0 flex-1">
                                                        <p className="truncate text-sm text-ad-foreground">{movie.title}</p>
                                                        <p className="mt-0.5 text-xs text-ad-muted-foreground">
                                                            {movie.mediaType === 'tv' ? 'Phim bộ' : 'Phim lẻ'}
                                                            {movie.releaseDate && (
                                                                <span className={mono}> · {movie.releaseDate.split('-')[0]}</span>
                                                            )}
                                                        </p>
                                                    </div>
                                                    <Plus className="size-4 text-ad-muted-foreground" />
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                </>
                            )}
                        </div>
                    </Field>
                )}

                <div className="grid grid-cols-1 gap-x-8 gap-y-6 md:grid-cols-2">
                    {/* Basic Info */}
                    <div className="space-y-6">
                        <FieldSet>
                            <FieldLegend>Thông tin cơ bản</FieldLegend>
                            <FieldGroup className="gap-4">
                                <Field>
                                    <FieldLabel htmlFor="banner-title">Tên phim</FieldLabel>
                                    <Input
                                        id="banner-title"
                                        required
                                        name="title"
                                        value={formData.title}
                                        onChange={handleChange}
                                        placeholder="Ví dụ: Người lạ trong thành phố"
                                    />
                                </Field>

                                <Field>
                                    <FieldLabel htmlFor="banner-original-title">Tên gốc</FieldLabel>
                                    <Input
                                        id="banner-original-title"
                                        name="originalTitle"
                                        value={formData.originalTitle ?? ''}
                                        onChange={handleChange}
                                        placeholder="Ví dụ: Stranger in the City"
                                    />
                                </Field>

                                <div className="grid grid-cols-2 gap-4">
                                    <Field>
                                        <FieldLabel>Loại</FieldLabel>
                                        <Select
                                            items={MEDIA_TYPE_ITEMS}
                                            value={formData.mediaType}
                                            onValueChange={(value) =>
                                                setFormData(prev => ({ ...prev, mediaType: value as AdminTopBanner['mediaType'] }))
                                            }
                                        >
                                            <SelectTrigger className="w-full">
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {MEDIA_TYPE_ITEMS.map((item) => (
                                                    <SelectItem key={item.value} value={item.value}>
                                                        {item.label}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </Field>
                                    <Field>
                                        <FieldLabel htmlFor="banner-order">Thứ tự</FieldLabel>
                                        <Input
                                            id="banner-order"
                                            type="number"
                                            name="order"
                                            value={formData.order}
                                            onChange={handleChange}
                                            className={mono}
                                        />
                                    </Field>
                                </div>
                            </FieldGroup>
                        </FieldSet>

                        <FieldSet>
                            <FieldLegend>Định danh và thông số</FieldLegend>
                            <FieldGroup className="gap-4">
                                <div className="grid grid-cols-2 gap-4">
                                    <Field>
                                        <FieldLabel htmlFor="banner-slug">
                                            <Hash className="size-3.5 text-ad-muted-foreground" /> Slug KKPhim
                                        </FieldLabel>
                                        <Input
                                            id="banner-slug"
                                            name="slug"
                                            value={formData.slug ?? ''}
                                            onChange={handleChange}
                                            className={mono}
                                            placeholder="nguoi-la-truyen"
                                        />
                                    </Field>
                                    <Field>
                                        <FieldLabel htmlFor="banner-external-id">TMDB ID</FieldLabel>
                                        <Input
                                            id="banner-external-id"
                                            name="externalId"
                                            value={formData.externalId ?? ''}
                                            onChange={handleChange}
                                            className={mono}
                                            placeholder="10293"
                                        />
                                    </Field>
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <Field>
                                        <FieldLabel htmlFor="banner-rating">
                                            <Star className="size-3.5 text-ad-muted-foreground" /> Điểm IMDb/TMDB
                                        </FieldLabel>
                                        <Input
                                            id="banner-rating"
                                            type="number"
                                            step="0.1"
                                            name="rating"
                                            value={formData.rating ?? 0}
                                            onChange={handleChange}
                                            className={mono}
                                        />
                                    </Field>
                                    <Field>
                                        <FieldLabel htmlFor="banner-duration">
                                            <Clock className="size-3.5 text-ad-muted-foreground" /> Thời lượng (phút)
                                        </FieldLabel>
                                        <Input
                                            id="banner-duration"
                                            type="number"
                                            name="duration"
                                            value={formData.duration ?? 0}
                                            onChange={handleChange}
                                            className={mono}
                                        />
                                    </Field>
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <Field>
                                        <FieldLabel htmlFor="banner-episode">Tập hiện tại</FieldLabel>
                                        <Input
                                            id="banner-episode"
                                            name="episodeCurrent"
                                            value={formData.episodeCurrent ?? ''}
                                            onChange={handleChange}
                                            placeholder="Tập 12, Hoàn tất"
                                        />
                                    </Field>
                                    <Field>
                                        <FieldLabel htmlFor="banner-quality">Chất lượng</FieldLabel>
                                        <Input
                                            id="banner-quality"
                                            name="quality"
                                            value={formData.quality ?? ''}
                                            onChange={handleChange}
                                            placeholder="FHD, HD, CAM"
                                        />
                                    </Field>
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <Field>
                                        <FieldLabel htmlFor="banner-lang">Ngôn ngữ</FieldLabel>
                                        <Input
                                            id="banner-lang"
                                            name="lang"
                                            value={formData.lang ?? ''}
                                            onChange={handleChange}
                                            placeholder="Vietsub, Lồng tiếng"
                                        />
                                    </Field>
                                    <Field>
                                        <FieldLabel htmlFor="banner-release">Năm phát hành</FieldLabel>
                                        <Input
                                            id="banner-release"
                                            type="text"
                                            name="releaseDate"
                                            value={formData.releaseDate ?? ''}
                                            onChange={handleChange}
                                            className={mono}
                                            placeholder="2024"
                                        />
                                    </Field>
                                </div>

                                <Field>
                                    <FieldLabel htmlFor="banner-genres">Thể loại</FieldLabel>
                                    <Input
                                        id="banner-genres"
                                        value={formData.genres?.join(', ')}
                                        onChange={handleGenresChange}
                                        placeholder="Hành động, Viễn tưởng, Kịch tính"
                                    />
                                    <FieldDescription>Ngăn cách bằng dấu phẩy.</FieldDescription>
                                </Field>
                            </FieldGroup>
                        </FieldSet>
                    </div>

                    {/* Assets & Visuals */}
                    <div className="space-y-6">
                        <FieldSet>
                            <FieldLegend>Hình ảnh và video</FieldLegend>
                            <FieldGroup className="gap-4">
                                {/* Backdrop preview: the image is the content */}
                                <div className="aspect-video overflow-hidden rounded-lg bg-ad-muted ring-1 ring-ad-foreground/10">
                                    {formData.backdropUrl ? (
                                        <img src={formData.backdropUrl} alt="" className="h-full w-full object-cover" />
                                    ) : (
                                        <div className="flex h-full w-full items-center justify-center gap-2 text-sm text-ad-muted-foreground">
                                            <ImageIcon className="size-4" />
                                            Chưa có ảnh nền
                                        </div>
                                    )}
                                </div>

                                <Field>
                                    <FieldLabel htmlFor="banner-backdrop">Ảnh nền (backdrop URL)</FieldLabel>
                                    <Input
                                        id="banner-backdrop"
                                        name="backdropUrl"
                                        value={formData.backdropUrl ?? ''}
                                        onChange={handleChange}
                                        className={mono}
                                    />
                                </Field>

                                <Field>
                                    <FieldLabel htmlFor="banner-poster">Poster URL</FieldLabel>
                                    <Input
                                        id="banner-poster"
                                        name="posterUrl"
                                        value={formData.posterUrl ?? ''}
                                        onChange={handleChange}
                                        className={mono}
                                    />
                                </Field>

                                <Field>
                                    <FieldLabel htmlFor="banner-logo">Logo URL (PNG)</FieldLabel>
                                    <Input
                                        id="banner-logo"
                                        name="logoUrl"
                                        value={formData.logoUrl ?? ''}
                                        onChange={handleChange}
                                        className={mono}
                                    />
                                </Field>

                                <Field>
                                    <FieldLabel htmlFor="banner-trailer">
                                        <Video className="size-3.5 text-ad-muted-foreground" /> Trailer (YouTube URL)
                                    </FieldLabel>
                                    <Input
                                        id="banner-trailer"
                                        name="trailerUrl"
                                        value={formData.trailerUrl ?? ''}
                                        onChange={handleChange}
                                        className={mono}
                                    />
                                </Field>
                            </FieldGroup>
                        </FieldSet>

                        <Field>
                            <FieldLabel htmlFor="banner-description">Mô tả ngắn</FieldLabel>
                            <Textarea
                                id="banner-description"
                                name="description"
                                value={formData.description ?? ''}
                                onChange={handleChange}
                                rows={4}
                                placeholder="Tóm tắt nội dung phim"
                            />
                        </Field>

                        <label className="flex h-12 cursor-pointer items-center justify-between gap-4 rounded-lg border px-4">
                            <span className="text-sm text-ad-foreground">Hiển thị trên trang chủ</span>
                            <Switch
                                name="isActive"
                                checked={!!formData.isActive}
                                onCheckedChange={(checked) =>
                                    setFormData(prev => ({ ...prev, isActive: checked }))
                                }
                            />
                        </label>
                    </div>
                </div>
            </form>
        </AdminModal>
    );
}
