import React, { useState, useEffect } from 'react';
import { Save, Search, Loader2 } from 'lucide-react';
import { AdminCuratedMovie } from './curated-movie-card';
import { apiClient } from '@/shared/lib/api/client';
import { toast } from 'sonner';
import { cn } from '@/shared/lib/utils';
import { AdminModal, adminButton, adminField } from '@/features/admin/components/admin-ui';

/** Label + control wrapper for this form. */
function Field({ label, className, children }: { label: string; className?: string; children: React.ReactNode }) {
    return (
        <div className={className}>
            <label className={adminField.label}>{label}</label>
            {children}
        </div>
    );
}

const sectionTitle = 'text-sm font-medium text-admin-text';
const monoInput = cn(adminField.input, 'font-admin-mono');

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

    const handleCheckboxChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, checked } = e.target;
        setFormData((prev: Partial<AdminCuratedMovie>) => ({
            ...prev,
            [name]: checked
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
                    <button type="button" onClick={onClose} className={adminButton.ghost}>
                        Hủy
                    </button>
                    <button type="submit" form="curated-movie-form" disabled={isLoading} className={adminButton.primary}>
                        {isLoading ? <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.5} /> : <Save className="w-4 h-4" strokeWidth={1.5} />}
                        Lưu thay đổi
                    </button>
                </>
            }
        >
            <form id="curated-movie-form" onSubmit={handleSubmit} className="space-y-8">
                {/* Source Search (Only for New) */}
                {!movie && (
                    <div className="space-y-3">
                        <h3 className={sectionTitle}>Tìm từ nguồn KKPhim</h3>
                        <div className="flex gap-2">
                            <div className="relative flex-1">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-admin-muted pointer-events-none" strokeWidth={1.5} />
                                <input
                                    type="text"
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleSearch())}
                                    placeholder="Tên phim hoặc slug"
                                    className={cn(adminField.input, 'pl-9')}
                                />
                            </div>
                            <button
                                type="button"
                                onClick={handleSearch}
                                disabled={isSearching}
                                className={adminButton.secondary}
                            >
                                {isSearching ? <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.5} /> : <Search className="w-4 h-4" strokeWidth={1.5} />}
                                Tìm
                            </button>
                        </div>

                        {showResults && searchResults.length > 0 && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 max-h-56 overflow-y-auto custom-scrollbar p-1 bg-admin-page border border-admin-line rounded-xl">
                                {searchResults.map((res: any) => (
                                    <button
                                        key={res.slug}
                                        type="button"
                                        onClick={() => handleSelectMovie(res)}
                                        className="flex items-center gap-3 p-2 rounded-lg text-left hover:bg-admin-raised transition-colors duration-150 ease-admin"
                                    >
                                        <div className="w-9 h-[54px] bg-admin-raised border border-admin-line rounded-md overflow-hidden flex-shrink-0">
                                            {res.posterUrl && <img src={res.posterUrl} alt="" className="w-full h-full object-cover" />}
                                        </div>
                                        <div className="min-w-0">
                                            <div className="text-sm text-admin-text truncate">{res.title}</div>
                                            <div className="text-xs text-admin-muted truncate">{res.originalTitle}</div>
                                        </div>
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>
                )}

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    {/* Basic Info */}
                    <div className="space-y-4">
                        <h3 className={sectionTitle}>Thông tin chung</h3>
                        <Field label="Tiêu đề">
                            <input name="title" value={formData.title || ''} onChange={handleChange} required className={adminField.input} />
                        </Field>
                        <Field label="Tiêu đề gốc">
                            <input name="originalTitle" value={formData.originalTitle || ''} onChange={handleChange} className={adminField.input} />
                        </Field>
                        <div className="grid grid-cols-2 gap-4">
                            <Field label="Loại">
                                <select name="mediaType" value={formData.mediaType || 'MOVIE'} onChange={handleChange} className={adminField.select}>
                                    <option value="MOVIE">Phim lẻ</option>
                                    <option value="TV">Phim bộ</option>
                                </select>
                            </Field>
                            <Field label="Độ tuổi">
                                <input name="ageRating" value={formData.ageRating || ''} onChange={handleChange} className={monoInput} placeholder="T16" />
                            </Field>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <Field label="Tập hiện tại">
                                <input name="episodeCurrent" value={formData.episodeCurrent || ''} onChange={handleChange} className={monoInput} placeholder="Tập 7" />
                            </Field>
                            <Field label="Chất lượng">
                                <input name="quality" value={formData.quality || ''} onChange={handleChange} className={monoInput} placeholder="FHD" />
                            </Field>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <Field label="Ngôn ngữ">
                                <input name="lang" value={formData.lang || ''} onChange={handleChange} className={adminField.input} placeholder="Vietsub" />
                            </Field>
                            <Field label="Điểm đánh giá">
                                <input type="number" step="0.1" name="rating" value={formData.rating ?? 0} onChange={handleChange} className={monoInput} />
                            </Field>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <Field label="Thời lượng (phút)">
                                <input type="number" name="duration" value={formData.duration ?? 0} onChange={handleChange} className={monoInput} />
                            </Field>
                            <Field label="Năm phát hành">
                                <input type="number" name="releaseDate" value={formData.releaseDate || ''} onChange={handleChange} className={monoInput} placeholder="2024" />
                            </Field>
                        </div>
                        <Field label="Quốc gia">
                            <select name="category" value={formData.category || ''} onChange={handleChange} className={adminField.select}>
                                <option value="">Không phân loại</option>
                                <option value="KOREA">Hàn Quốc</option>
                                <option value="CHINA">Trung Quốc</option>
                                <option value="USUK">Âu Mỹ</option>
                            </select>
                        </Field>
                        <Field label="Thể loại">
                            <input
                                name="genres"
                                value={formData.genres?.join(', ') || ''}
                                onChange={handleGenresChange}
                                className={adminField.input}
                                placeholder="Hành động, Cổ trang"
                            />
                            <p className={adminField.hint}>Ngăn cách bằng dấu phẩy.</p>
                        </Field>
                        <Field label="Mô tả">
                            <textarea
                                name="description"
                                value={formData.description || ''}
                                onChange={handleChange}
                                rows={4}
                                className={cn(adminField.textarea, 'custom-scrollbar')}
                                placeholder="Tóm tắt nội dung phim"
                            />
                        </Field>
                    </div>

                    <div className="space-y-4">
                        <h3 className={sectionTitle}>Hình ảnh và đường dẫn</h3>
                        <div className="grid grid-cols-2 gap-4">
                            <Field label="Slug">
                                <input name="slug" value={formData.slug || ''} onChange={handleChange} className={monoInput} />
                            </Field>
                            <Field label="TMDB ID">
                                <input name="externalId" value={formData.externalId || ''} onChange={handleChange} className={monoInput} />
                            </Field>
                        </div>
                        <Field label="Poster URL">
                            <input name="posterUrl" value={formData.posterUrl || ''} onChange={handleChange} className={cn(monoInput, 'text-xs')} />
                        </Field>
                        <Field label="Backdrop URL">
                            <input name="backdropUrl" value={formData.backdropUrl || ''} onChange={handleChange} className={cn(monoInput, 'text-xs')} />
                        </Field>
                        <Field label="Logo URL">
                            <input name="logoUrl" value={formData.logoUrl || ''} onChange={handleChange} className={cn(monoInput, 'text-xs')} />
                        </Field>
                        <Field label="Trailer URL (YouTube)">
                            <input name="trailerUrl" value={formData.trailerUrl || ''} onChange={handleChange} className={cn(monoInput, 'text-xs')} />
                        </Field>

                        {(formData.posterUrl || formData.backdropUrl) && (
                            <div className="flex gap-3">
                                {formData.posterUrl && (
                                    <img src={formData.posterUrl} alt="" className="w-16 aspect-[2/3] object-cover rounded-lg border border-admin-line" />
                                )}
                                {formData.backdropUrl && (
                                    <img src={formData.backdropUrl} alt="" className="h-24 aspect-video object-cover rounded-lg border border-admin-line" />
                                )}
                            </div>
                        )}

                        <label className="flex items-center gap-3 pt-2 cursor-pointer group">
                            <span
                                className={cn(
                                    'relative w-9 h-5 rounded-full shrink-0 transition-colors duration-150 ease-admin',
                                    formData.isActive ? 'bg-admin-accent' : 'bg-admin-raised border border-admin-line'
                                )}
                            >
                                <input
                                    type="checkbox"
                                    name="isActive"
                                    checked={formData.isActive}
                                    onChange={handleCheckboxChange}
                                    className="sr-only"
                                />
                                <span
                                    className={cn(
                                        'absolute top-0.5 w-4 h-4 rounded-full bg-white transition-[left] duration-150 ease-admin',
                                        formData.isActive ? 'left-[18px]' : 'left-0.5'
                                    )}
                                />
                            </span>
                            <span className="text-sm text-admin-secondary group-hover:text-admin-text transition-colors duration-150 ease-admin">Hiện trên trang chủ</span>
                        </label>
                    </div>
                </div>
            </form>
        </AdminModal>
    );
};
