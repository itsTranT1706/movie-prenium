import React, { useState, useEffect } from 'react';
import { Save, Search, Loader2 } from 'lucide-react';
import { AdminCuratedMovie } from './curated-movie-card';
import { apiClient } from '@/shared/lib/api/client';
import { toast } from 'sonner';
import { cn } from '@/shared/lib/utils';
import { AdminModal } from '@/features/admin/components/admin-ui';
import { Button } from '@/features/admin/ui/button';
import { Field, FieldDescription, FieldGroup, FieldLabel, FieldLegend, FieldSet } from '@/features/admin/ui/field';
import { Input } from '@/features/admin/ui/input';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/features/admin/ui/input-group';
import { Textarea } from '@/features/admin/ui/textarea';
import { Switch } from '@/features/admin/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/features/admin/ui/select';

/** Label + control wrapper for this form (AdminCN Field). */
function FormField({ label, hint, className, children }: { label: string; hint?: string; className?: string; children: React.ReactNode }) {
    return (
        <Field className={cn('gap-2', className)}>
            <FieldLabel>{label}</FieldLabel>
            {children}
            {hint && <FieldDescription>{hint}</FieldDescription>}
        </Field>
    );
}

/** Native-value select on Base UI Select; calls onValue with the chosen option value. */
function OptionSelect({
    value,
    options,
    onValue,
}: {
    value: string;
    options: { value: string; label: string }[];
    onValue: (value: string) => void;
}) {
    return (
        <Select items={options} value={value} onValueChange={(next) => onValue((next as string | null) ?? '')}>
            <SelectTrigger className="w-full">
                <SelectValue />
            </SelectTrigger>
            <SelectContent>
                {options.map((option) => (
                    <SelectItem key={option.value || 'none'} value={option.value}>
                        {option.label}
                    </SelectItem>
                ))}
            </SelectContent>
        </Select>
    );
}

const MEDIA_TYPE_OPTIONS = [
    { value: 'MOVIE', label: 'Phim lẻ' },
    { value: 'TV', label: 'Phim bộ' },
];

const CATEGORY_OPTIONS = [
    { value: '', label: 'Không phân loại' },
    { value: 'KOREA', label: 'Hàn Quốc' },
    { value: 'CHINA', label: 'Trung Quốc' },
    { value: 'USUK', label: 'Âu Mỹ' },
];

interface CuratedMovieFormModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSuccess: () => void;
    movie?: AdminCuratedMovie | null;
    listKey: string;
}

export const CuratedMovieFormModal: React.FC<CuratedMovieFormModalProps> = ({
    isOpen,
    onClose,
    onSuccess,
    movie,
    listKey
}) => {
    const [formData, setFormData] = useState<Partial<AdminCuratedMovie>>({
        listKey,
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
        genres: [],
        ageRating: '',
        episodeCurrent: '',
        quality: '',
        lang: '',
        releaseDate: '',
        isActive: true,
        category: ''
    });

    const [isLoading, setIsLoading] = useState(false);
    const [isSearching, setIsSearching] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [searchResults, setSearchResults] = useState<any[]>([]);
    const [showResults, setShowResults] = useState(false);

    useEffect(() => {
        if (movie) {
            const nestedMovie = movie.movie || {};
            setFormData({
                ...movie,
                title: nestedMovie.title || movie.title || '',
                originalTitle: nestedMovie.originalTitle || movie.originalTitle || '',
                slug: nestedMovie.slug || movie.slug || '',
                externalId: nestedMovie.externalId || movie.externalId || '',
                mediaType: nestedMovie.mediaType || movie.mediaType || 'MOVIE',
                description: nestedMovie.description || movie.description || '',
                posterUrl: nestedMovie.posterUrl || movie.posterUrl || '',
                backdropUrl: nestedMovie.backdropUrl || movie.backdropUrl || '',
                logoUrl: nestedMovie.logoUrl || movie.logoUrl || '',
                trailerUrl: nestedMovie.trailerUrl || movie.trailerUrl || '',
                rating: nestedMovie.rating || movie.rating || 0,
                duration: nestedMovie.duration || movie.duration || 0,
                genres: nestedMovie.genres || movie.genres || [],
                ageRating: nestedMovie.ageRating || movie.ageRating || '',
                episodeCurrent: nestedMovie.episodeCurrent || movie.episodeCurrent || '',
                quality: nestedMovie.quality || movie.quality || '',
                lang: nestedMovie.lang || movie.lang || '',
                releaseDate: nestedMovie.releaseDate || movie.releaseDate || '',
                listKey: movie.listKey || listKey
            });
        } else {
            setFormData({
                listKey,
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
                genres: [],
                ageRating: '',
                episodeCurrent: '',
                quality: '',
                lang: '',
                releaseDate: '',
                isActive: true,
                category: ''
            });
        }
    }, [movie, listKey, isOpen]);

    const handleSearch = async () => {
        if (!searchQuery.trim()) return;
        setIsSearching(true);
        setShowResults(true);
        try {
            const results = await apiClient.searchMovies(searchQuery);
            setSearchResults(results.data?.items || []);
        } catch (error) {
            console.error('Search error:', error);
            toast.error('Lỗi khi tìm kiếm phim');
        } finally {
            setIsSearching(false);
        }
    };

    const handleSelectMovie = async (selectedMovie: any) => {
        setFormData((prev: Partial<AdminCuratedMovie>) => ({
            ...prev,
            title: selectedMovie.title,
            originalTitle: selectedMovie.originalTitle,
            slug: selectedMovie.slug,
            externalId: selectedMovie.externalId || selectedMovie.slug,
            mediaType: selectedMovie.mediaType === 'tv' ? 'TV' : 'MOVIE',
            description: selectedMovie.description || '',
            posterUrl: selectedMovie.posterUrl || '',
            backdropUrl: selectedMovie.backdropUrl || '',
        }));

        try {
            setIsSearching(true);
            const response = await apiClient.getMovieDetails(selectedMovie.slug, true);
            
            if (response.success && response.data) {
                const movieData = (response.data as any).movie || response.data;

                setFormData((prev: Partial<AdminCuratedMovie>) => ({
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
                    ageRating: movieData.ageRating || prev.ageRating || '',
                    episodeCurrent: movieData.episodeCurrent || prev.episodeCurrent || '',
                    quality: movieData.quality || prev.quality || '',
                    lang: movieData.lang || prev.lang || '',
                    releaseDate: movieData.releaseDate || prev.releaseDate || ''
                }));
                toast.success(`Đã tổng hợp dữ liệu chi tiết cho: ${movieData.title}`);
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
        const { name, value } = e.target;
        setFormData((prev: Partial<AdminCuratedMovie>) => ({
            ...prev,
            [name]: name === 'rating' || name === 'duration' ? Number(value) : value
        }));
    };

    const handleGenresChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const value = e.target.value;
        setFormData((prev: Partial<AdminCuratedMovie>) => ({
            ...prev,
            genres: value.split(',').map(g => g.trim()).filter(Boolean)
        }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);

        try {
            const endpoint = movie ? `/curated-movies/${movie.id}` : '/curated-movies';
            const method = movie ? 'PATCH' : 'POST';
            
            const response = await apiClient.request(endpoint, {
                method,
                body: JSON.stringify(formData)
            });

            if (response.success) {
                toast.success(movie ? 'Cập nhật thành công' : 'Thêm thành công');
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

    return (
        <AdminModal
            open={isOpen}
            onClose={onClose}
            size="xl"
            title={movie ? 'Sửa phim' : 'Thêm phim vào mục'}
            description={<span className="font-admin-mono">{listKey}</span>}
            footer={
                <>
                    <Button type="button" variant="outline" onClick={onClose}>
                        Hủy
                    </Button>
                    <Button type="submit" form="curated-movie-form" disabled={isLoading}>
                        {isLoading ? <Loader2 className="animate-spin" /> : <Save />}
                        Lưu thay đổi
                    </Button>
                </>
            }
        >
            <form id="curated-movie-form" onSubmit={handleSubmit} className="space-y-8">
                {/* Source Search (Only for New) */}
                {!movie && (
                    <FieldSet className="gap-3 rounded-lg border bg-ad-muted/30 p-4">
                        <FieldLegend variant="label">Tìm từ nguồn KKPhim</FieldLegend>
                        <div className="flex gap-2">
                            <InputGroup className="flex-1">
                                <InputGroupAddon>
                                    <Search />
                                </InputGroupAddon>
                                <InputGroupInput
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleSearch())}
                                    placeholder="Tên phim hoặc slug"
                                />
                            </InputGroup>
                            <Button type="button" variant="outline" onClick={handleSearch} disabled={isSearching}>
                                {isSearching ? <Loader2 className="animate-spin" /> : <Search />}
                                Tìm
                            </Button>
                        </div>

                        {showResults && searchResults.length > 0 && (
                            <div className="custom-scrollbar grid max-h-56 grid-cols-1 gap-1 overflow-y-auto rounded-lg border bg-ad-background p-1 sm:grid-cols-2">
                                {searchResults.map((res: any) => (
                                    <button
                                        key={res.slug}
                                        type="button"
                                        onClick={() => handleSelectMovie(res)}
                                        className="flex items-center gap-3 rounded-md p-2 text-left transition-colors hover:bg-ad-muted"
                                    >
                                        <div className="h-[54px] w-9 flex-shrink-0 overflow-hidden rounded-md border bg-ad-muted">
                                            {res.posterUrl && <img src={res.posterUrl} alt="" className="h-full w-full object-cover" />}
                                        </div>
                                        <div className="min-w-0">
                                            <div className="truncate text-sm text-ad-foreground">{res.title}</div>
                                            <div className="truncate text-xs text-ad-muted-foreground">{res.originalTitle}</div>
                                        </div>
                                    </button>
                                ))}
                            </div>
                        )}
                    </FieldSet>
                )}

                <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
                    {/* Basic Info */}
                    <FieldSet>
                        <FieldLegend>Thông tin chung</FieldLegend>
                        <FieldGroup className="gap-4">
                            <FormField label="Tiêu đề">
                                <Input name="title" value={formData.title || ''} onChange={handleChange} required />
                            </FormField>
                            <FormField label="Tiêu đề gốc">
                                <Input name="originalTitle" value={formData.originalTitle || ''} onChange={handleChange} />
                            </FormField>
                            <div className="grid grid-cols-2 gap-4">
                                <FormField label="Loại">
                                    <OptionSelect
                                        value={formData.mediaType || 'MOVIE'}
                                        options={MEDIA_TYPE_OPTIONS}
                                        onValue={(value) => setFormData((prev: Partial<AdminCuratedMovie>) => ({ ...prev, mediaType: value as AdminCuratedMovie['mediaType'] }))}
                                    />
                                </FormField>
                                <FormField label="Độ tuổi">
                                    <Input name="ageRating" value={formData.ageRating || ''} onChange={handleChange} className="font-admin-mono" placeholder="T16" />
                                </FormField>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <FormField label="Tập hiện tại">
                                    <Input name="episodeCurrent" value={formData.episodeCurrent || ''} onChange={handleChange} className="font-admin-mono" placeholder="Tập 7" />
                                </FormField>
                                <FormField label="Chất lượng">
                                    <Input name="quality" value={formData.quality || ''} onChange={handleChange} className="font-admin-mono" placeholder="FHD" />
                                </FormField>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <FormField label="Ngôn ngữ">
                                    <Input name="lang" value={formData.lang || ''} onChange={handleChange} placeholder="Vietsub" />
                                </FormField>
                                <FormField label="Điểm đánh giá">
                                    <Input type="number" step="0.1" name="rating" value={formData.rating ?? 0} onChange={handleChange} className="font-admin-mono" />
                                </FormField>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <FormField label="Thời lượng (phút)">
                                    <Input type="number" name="duration" value={formData.duration ?? 0} onChange={handleChange} className="font-admin-mono" />
                                </FormField>
                                <FormField label="Năm phát hành">
                                    <Input type="number" name="releaseDate" value={formData.releaseDate || ''} onChange={handleChange} className="font-admin-mono" placeholder="2024" />
                                </FormField>
                            </div>
                            <FormField label="Quốc gia">
                                <OptionSelect
                                    value={formData.category || ''}
                                    options={CATEGORY_OPTIONS}
                                    onValue={(value) => setFormData((prev: Partial<AdminCuratedMovie>) => ({ ...prev, category: value }))}
                                />
                            </FormField>
                            <FormField label="Thể loại" hint="Ngăn cách bằng dấu phẩy.">
                                <Input
                                    name="genres"
                                    value={formData.genres?.join(', ') || ''}
                                    onChange={handleGenresChange}
                                    placeholder="Hành động, Cổ trang"
                                />
                            </FormField>
                            <FormField label="Mô tả">
                                <Textarea
                                    name="description"
                                    value={formData.description || ''}
                                    onChange={handleChange}
                                    rows={4}
                                    className="custom-scrollbar"
                                    placeholder="Tóm tắt nội dung phim"
                                />
                            </FormField>
                        </FieldGroup>
                    </FieldSet>

                    <FieldSet>
                        <FieldLegend>Hình ảnh và đường dẫn</FieldLegend>
                        <FieldGroup className="gap-4">
                            <div className="grid grid-cols-2 gap-4">
                                <FormField label="Slug">
                                    <Input name="slug" value={formData.slug || ''} onChange={handleChange} className="font-admin-mono" />
                                </FormField>
                                <FormField label="TMDB ID">
                                    <Input name="externalId" value={formData.externalId || ''} onChange={handleChange} className="font-admin-mono" />
                                </FormField>
                            </div>
                            <FormField label="Poster URL">
                                <Input name="posterUrl" value={formData.posterUrl || ''} onChange={handleChange} className="font-admin-mono text-xs md:text-xs" />
                            </FormField>
                            <FormField label="Backdrop URL">
                                <Input name="backdropUrl" value={formData.backdropUrl || ''} onChange={handleChange} className="font-admin-mono text-xs md:text-xs" />
                            </FormField>
                            <FormField label="Logo URL">
                                <Input name="logoUrl" value={formData.logoUrl || ''} onChange={handleChange} className="font-admin-mono text-xs md:text-xs" />
                            </FormField>
                            <FormField label="Trailer URL (YouTube)">
                                <Input name="trailerUrl" value={formData.trailerUrl || ''} onChange={handleChange} className="font-admin-mono text-xs md:text-xs" />
                            </FormField>

                            {(formData.posterUrl || formData.backdropUrl) && (
                                <div className="flex gap-3">
                                    {formData.posterUrl && (
                                        <img src={formData.posterUrl} alt="" className="aspect-[2/3] w-16 rounded-lg border object-cover" />
                                    )}
                                    {formData.backdropUrl && (
                                        <img src={formData.backdropUrl} alt="" className="aspect-video h-24 rounded-lg border object-cover" />
                                    )}
                                </div>
                            )}

                            <Field orientation="horizontal" className="rounded-lg border p-4">
                                <div className="flex flex-1 flex-col gap-1">
                                    <FieldLabel htmlFor="curated-movie-active">Hiện trên trang chủ</FieldLabel>
                                    <FieldDescription>Tắt để ẩn phim mà không xóa khỏi mục.</FieldDescription>
                                </div>
                                <Switch
                                    id="curated-movie-active"
                                    checked={!!formData.isActive}
                                    onCheckedChange={(checked) => setFormData((prev: Partial<AdminCuratedMovie>) => ({ ...prev, isActive: checked }))}
                                />
                            </Field>
                        </FieldGroup>
                    </FieldSet>
                </div>
            </form>
        </AdminModal>
    );
};
