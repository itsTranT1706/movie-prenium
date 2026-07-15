import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Save, Search, Film, Calendar, Star, Clock, Globe, Info, Image as ImageIcon } from 'lucide-react';
import { AdminCuratedMovie } from './curated-movie-card';
import { apiClient } from '@/shared/lib/api/client';
import { toast } from 'sonner';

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

    if (!isOpen) return null;

    return (
        <AnimatePresence>
            <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
                <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    onClick={onClose}
                    className="fixed inset-0 bg-black/60 backdrop-blur-sm" 
                />
                
                <motion.div
                    initial={{ opacity: 0, scale: 0.95, y: 20 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95, y: 20 }}
                    className="relative w-full max-w-4xl bg-[#121214] border border-white/5 rounded-3xl shadow-2xl overflow-hidden glassmorphism"
                >
                    {/* Header */}
                    <div className="flex items-center justify-between p-6 border-b border-white/5 bg-white/5">
                        <div className="flex items-center gap-4">
                            <div className="w-12 h-12 rounded-2xl bg-[#e50914]/10 flex items-center justify-center border border-[#e50914]/20">
                                <Film className="w-6 h-6 text-[#e50914]" />
                            </div>
                            <div>
                                <h2 className="text-xl font-black text-white">{movie ? 'Chỉnh sửa Phim' : 'Thêm Phim vào Danh sách'}</h2>
                                <p className="text-xs font-bold text-zinc-500 uppercase tracking-widest">{listKey}</p>
                            </div>
                        </div>
                        <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-full transition-colors">
                            <X className="w-6 h-6 text-zinc-400" />
                        </button>
                    </div>

                    <form onSubmit={handleSubmit} className="p-8 space-y-8 max-h-[70vh] overflow-y-auto custom-scrollbar">
                        {/* Source Search (Only for New) */}
                        {!movie && (
                            <div className="space-y-4">
                                <h3 className="text-[10px] uppercase tracking-widest text-[#e50914] font-black">Tìm kiếm từ nguồn (KKPhim)</h3>
                                <div className="flex gap-2">
                                    <div className="relative flex-1">
                                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                                        <input 
                                            type="text" 
                                            value={searchQuery}
                                            onChange={(e) => setSearchQuery(e.target.value)}
                                            onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleSearch())}
                                            placeholder="Tìm phim theo tên hoặc slug..." 
                                            className="w-full bg-white/5 border border-white/5 rounded-2xl py-3 pl-12 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-[#e50914]/50 transition-all"
                                        />
                                    </div>
                                    <button 
                                        type="button"
                                        onClick={handleSearch}
                                        disabled={isSearching}
                                        className="bg-[#e50914] text-white px-6 rounded-2xl font-bold text-sm hover:bg-[#b90710] transition-colors disabled:opacity-50 flex items-center gap-2"
                                    >
                                        {isSearching ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Search className="w-4 h-4" />}
                                        Tìm kiếm
                                    </button>
                                </div>

                                {showResults && searchResults.length > 0 && (
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-48 overflow-y-auto p-2 bg-white/5 rounded-2xl border border-white/5">
                                        {searchResults.map((res: any) => (
                                            <button
                                                key={res.slug}
                                                type="button"
                                                onClick={() => handleSelectMovie(res)}
                                                className="flex items-center gap-3 p-2 hover:bg-white/10 rounded-xl transition-all text-left border border-transparent hover:border-white/10 group"
                                            >
                                                <div className="w-10 h-14 bg-zinc-800 rounded-lg overflow-hidden flex-shrink-0">
                                                    {res.posterUrl && <img src={res.posterUrl} alt="" className="w-full h-full object-cover" />}
                                                </div>
                                                <div className="min-w-0">
                                                    <div className="text-xs font-bold text-white truncate group-hover:text-[#e50914]">{res.title}</div>
                                                    <div className="text-[10px] text-zinc-500 truncate">{res.originalTitle}</div>
                                                </div>
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}

                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                             {/* Basic Info */}
                             <div className="space-y-6">
                                 <h3 className="text-[10px] uppercase tracking-widest text-[#e50914] font-black">Thông tin chung</h3>
                                 <div className="space-y-4">
                                     <div className="space-y-2">
                                          <label className="text-xs font-bold text-zinc-400 font-mono italic px-2">Tiêu đề *</label>
                                          <input name="title" value={formData.title || ''} onChange={handleChange} required className="w-full bg-white/5 border border-white/5 rounded-xl py-3 px-4 text-sm focus:outline-none" />
                                     </div>
                                     <div className="space-y-2">
                                          <label className="text-xs font-bold text-zinc-400 font-mono italic px-2">Tiêu đề gốc</label>
                                          <input name="originalTitle" value={formData.originalTitle || ''} onChange={handleChange} className="w-full bg-white/5 border border-white/5 rounded-xl py-3 px-4 text-sm focus:outline-none" />
                                     </div>
                                     <div className="grid grid-cols-2 gap-4">
                                          <div className="space-y-2">
                                               <label className="text-xs font-bold text-zinc-400 font-mono italic px-2">Loại</label>
                                               <select name="mediaType" value={formData.mediaType || 'MOVIE'} onChange={handleChange} className="w-full bg-white/5 border border-white/5 rounded-xl py-3 px-4 text-sm focus:outline-none appearance-none font-bold text-white">
                                                   <option value="MOVIE" className="bg-[#121214]">Movie</option>
                                                   <option value="TV" className="bg-[#121214]">TV Show</option>
                                               </select>
                                          </div>
                                          <div className="space-y-2">
                                               <label className="text-xs font-bold text-zinc-400 font-mono italic px-2">Độ tuổi (VD: 16+)</label>
                                               <input name="ageRating" value={formData.ageRating || ''} onChange={handleChange} className="w-full bg-white/5 border border-white/5 rounded-xl py-3 px-4 text-sm focus:outline-none font-mono" placeholder="T16, 18+..." />
                                          </div>
                                     </div>
                                     <div className="grid grid-cols-2 gap-4">
                                          <div className="space-y-2">
                                               <label className="text-xs font-bold text-zinc-400 font-mono italic px-2">Tập hiện tại</label>
                                               <input name="episodeCurrent" value={formData.episodeCurrent || ''} onChange={handleChange} className="w-full bg-white/5 border border-white/5 rounded-xl py-3 px-4 text-sm focus:outline-none font-mono" placeholder="Tập 7" />
                                          </div>
                                          <div className="space-y-2">
                                               <label className="text-xs font-bold text-zinc-400 font-mono italic px-2">Chất lượng</label>
                                               <input name="quality" value={formData.quality || ''} onChange={handleChange} className="w-full bg-white/5 border border-white/5 rounded-xl py-3 px-4 text-sm focus:outline-none font-mono" placeholder="FHD" />
                                          </div>
                                     </div>
                                     <div className="grid grid-cols-2 gap-4">
                                          <div className="space-y-2">
                                               <label className="text-xs font-bold text-zinc-400 font-mono italic px-2">Ngôn ngữ</label>
                                               <input name="lang" value={formData.lang || ''} onChange={handleChange} className="w-full bg-white/5 border border-white/5 rounded-xl py-3 px-4 text-sm focus:outline-none font-mono" placeholder="Vietsub" />
                                          </div>
                                          <div className="space-y-2">
                                               <label className="text-xs font-bold text-zinc-400 font-mono italic px-2">Rating</label>
                                               <input type="number" step="0.1" name="rating" value={formData.rating ?? 0} onChange={handleChange} className="w-full bg-white/5 border border-white/5 rounded-xl py-3 px-4 text-sm focus:outline-none font-mono" />
                                          </div>
                                     </div>
                                     <div className="grid grid-cols-2 gap-4">
                                          <div className="space-y-2">
                                               <label className="text-xs font-bold text-zinc-400 font-mono italic px-2">Thời lượng (phút)</label>
                                               <input type="number" name="duration" value={formData.duration ?? 0} onChange={handleChange} className="w-full bg-white/5 border border-white/5 rounded-xl py-3 px-4 text-sm focus:outline-none font-mono" />
                                          </div>
                                          <div className="space-y-2">
                                               <label className="text-xs font-bold text-zinc-400 font-mono italic px-2">Năm phát hành</label>
                                               <input type="number" name="releaseDate" value={formData.releaseDate || ''} onChange={handleChange} className="w-full bg-white/5 border border-white/5 rounded-xl py-3 px-4 text-sm focus:outline-none font-mono" placeholder="2024" />
                                          </div>
                                     </div>
                                     <div className="space-y-2">
                                          <label className="text-xs font-bold text-zinc-400 font-mono italic px-2 text-[#e50914]">Phân loại (Quốc gia)</label>
                                          <select name="category" value={formData.category || ''} onChange={handleChange} className="w-full bg-white/5 border border-white/5 rounded-xl py-3 px-4 text-sm focus:outline-none appearance-none font-bold text-white">
                                              <option value="" className="bg-[#121214]">Không phân loại</option>
                                              <option value="KOREA" className="bg-[#121214]">Hàn Quốc</option>
                                              <option value="CHINA" className="bg-[#121214]">Trung Quốc</option>
                                              <option value="USUK" className="bg-[#121214]">Âu Mỹ</option>
                                          </select>
                                     </div>
                                     <div className="space-y-2">
                                          <label className="text-xs font-bold text-zinc-400 font-mono italic px-2">Thể loại (Ngăn cách bằng dấu phẩy)</label>
                                          <input 
                                              name="genres" 
                                              value={formData.genres?.join(', ') || ''} 
                                              onChange={handleGenresChange} 
                                              className="w-full bg-white/5 border border-white/5 rounded-xl py-3 px-4 text-sm focus:outline-none focus:ring-1 focus:ring-[#e50914]/50 transition-all" 
                                              placeholder="Hành động, Cổ trang, Viễn tưởng..."
                                          />
                                     </div>
                                     <div className="space-y-2">
                                          <label className="text-xs font-bold text-zinc-400 font-mono italic px-2">Mô tả phim</label>
                                          <textarea 
                                              name="description" 
                                              value={formData.description || ''} 
                                              onChange={handleChange} 
                                              rows={4}
                                              className="w-full bg-white/5 border border-white/5 rounded-xl py-3 px-4 text-sm focus:outline-none focus:ring-1 focus:ring-[#e50914]/50 transition-all resize-none custom-scrollbar" 
                                              placeholder="Nhập nội dung tóm tắt phim..."
                                          />
                                     </div>
                                 </div>
                             </div>

                            <div className="space-y-4">
                                <h3 className="text-[10px] uppercase tracking-widest text-[#e50914] font-black">Assets & Routing</h3>
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <label className="text-xs font-bold text-zinc-400 font-mono italic px-2">Slug</label>
                                        <input name="slug" value={formData.slug || ''} onChange={handleChange} className="w-full bg-white/5 border border-white/5 rounded-xl py-3 px-4 text-xs font-mono" />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-xs font-bold text-zinc-400 font-mono italic px-2">TMDB ID</label>
                                        <input name="externalId" value={formData.externalId || ''} onChange={handleChange} className="w-full bg-white/5 border border-white/5 rounded-xl py-3 px-4 text-xs font-mono" />
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <label className="text-xs font-bold text-zinc-400 font-mono italic px-2 text-[10px]">Poster URL</label>
                                    <input name="posterUrl" value={formData.posterUrl || ''} onChange={handleChange} className="w-full bg-white/5 border border-white/5 rounded-xl py-2 px-4 text-[10px] font-mono" />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-xs font-bold text-zinc-400 font-mono italic px-2 text-[10px]">Backdrop URL</label>
                                    <input name="backdropUrl" value={formData.backdropUrl || ''} onChange={handleChange} className="w-full bg-white/5 border border-white/5 rounded-xl py-2 px-4 text-[10px] font-mono" />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-xs font-bold text-zinc-400 font-mono italic px-2 text-[10px]">Logo URL</label>
                                    <input name="logoUrl" value={formData.logoUrl || ''} onChange={handleChange} className="w-full bg-white/5 border border-white/5 rounded-xl py-2 px-4 text-[10px] font-mono" />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-xs font-bold text-zinc-400 font-mono italic px-2 text-[10px]">Trailer URL (Youtube)</label>
                                    <input name="trailerUrl" value={formData.trailerUrl || ''} onChange={handleChange} className="w-full bg-white/5 border border-white/5 rounded-xl py-2 px-4 text-[10px] font-mono" />
                                </div>

                                <div className="pt-4">
                                    <label className="flex items-center gap-3 cursor-pointer group">
                                        <div
                                            style={{
                                                position: 'relative',
                                                width: '48px',
                                                height: '24px',
                                                borderRadius: '12px',
                                                backgroundColor: formData.isActive ? '#e50914' : '#3f3f46',
                                                transition: 'background-color 0.3s',
                                                flexShrink: 0,
                                            }}
                                        >
                                            <input
                                                type="checkbox"
                                                name="isActive"
                                                checked={formData.isActive}
                                                onChange={handleCheckboxChange}
                                                className="sr-only"
                                            />
                                            <div
                                                style={{
                                                    position: 'absolute',
                                                    top: '4px',
                                                    left: formData.isActive ? '28px' : '4px',
                                                    width: '16px',
                                                    height: '16px',
                                                    borderRadius: '50%',
                                                    backgroundColor: '#ffffff',
                                                    transition: 'left 0.3s',
                                                    boxShadow: '0 1px 3px rgba(0,0,0,0.4)',
                                                }}
                                            />
                                        </div>
                                        <span className="text-sm font-bold text-zinc-400 group-hover:text-white transition-colors">Hiển thị trên trang chủ</span>
                                    </label>
                                </div>
                            </div>
                        </div>

                        <div className="flex gap-4 pt-6 border-t border-white/5">
                            <button
                                type="button"
                                onClick={onClose}
                                className="flex-1 py-4 bg-white/5 hover:bg-white/10 text-white rounded-2xl font-black transition-all"
                            >
                                Hủy
                            </button>
                            <button
                                type="submit"
                                disabled={isLoading}
                                className="flex-[2] py-4 bg-[#e50914] hover:bg-[#b90710] text-white rounded-2xl font-black shadow-lg shadow-[#e50914]/20 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                            >
                                {isLoading ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Save className="w-5 h-5" />}
                                Lưu Thay Đổi
                            </button>
                        </div>
                    </form>
                </motion.div>
            </div>
        </AnimatePresence>
    );
};
