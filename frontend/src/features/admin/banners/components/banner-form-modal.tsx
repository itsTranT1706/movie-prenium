'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Save, Loader2, Sparkles, Hash, Info, Image as ImageIcon, Video, Calendar, Star, Clock, Search, Film, Plus } from 'lucide-react';
import { apiClient } from '@/shared/lib/api';
import { AdminTopBanner } from './banner-management-client';
import { toast } from 'sonner';
import { cn } from '@/shared/lib/utils';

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
                    style={{
                        boxShadow: '0 0 40px rgba(0,0,0,0.5), inset 0 0 0 1px rgba(255,255,255,0.05)'
                    }}
                >
                    {/* Glassmorphism Refraction Edge */}
                    <div className="absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-white/10 to-transparent" />
                    
                    {/* Modal Header */}
                    <div className="flex items-center justify-between px-8 py-6 border-b border-white/5 bg-white/[0.02]">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-[#e50914]/10 rounded-xl">
                                <Sparkles className="w-5 h-5 text-[#e50914]" />
                            </div>
                            <div>
                                <h2 className="text-xl font-bold text-white leading-tight">
                                    {banner ? 'Chỉnh sửa Banner' : 'Thêm Banner Mới'}
                                </h2>
                                <p className="text-zinc-500 text-xs font-medium">Cung cấp thông tin chi tiết cho banner phim nổi bật.</p>
                            </div>
                        </div>
                        <button 
                            onClick={onClose}
                            className="p-2 text-zinc-500 hover:text-white hover:bg-white/5 rounded-full transition-all"
                        >
                            <X className="w-6 h-6" />
                        </button>
                    </div>

                    {/* Modal Body */}
                    <form onSubmit={handleSubmit} className="p-8">
                        {/* Movie Search & Auto-fill Section */}
                        {!banner && (
                            <div className="mb-8 relative z-20">
                                <label className="text-xs font-black uppercase tracking-widest text-[#e50914] mb-3 block italic">
                                    Công cụ hỗ trợ nhanh
                                </label>
                                <div className="relative group">
                                    <div className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500 group-focus-within:text-[#e50914] transition-colors">
                                        {isSearching ? <Loader2 className="w-5 h-5 animate-spin" /> : <Search className="w-5 h-5" />}
                                    </div>
                                    <input 
                                        type="text"
                                        value={searchQuery}
                                        onChange={(e) => setSearchQuery(e.target.value)}
                                        onFocus={() => searchQuery.length >= 2 && setShowResults(true)}
                                        placeholder="Tìm phim để tự động điền dữ liệu (Ví dụ: Iron Man, Spider-man...)"
                                        className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 pl-12 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-[#e50914]/30 focus:bg-white/10 transition-all font-medium placeholder:text-zinc-600 shadow-inner"
                                    />
                                    
                                    {/* Search Results Dropdown */}
                                    <AnimatePresence>
                                        {showResults && searchResults.length > 0 && (
                                            <>
                                                <motion.div 
                                                    initial={{ opacity: 0 }}
                                                    animate={{ opacity: 1 }}
                                                    exit={{ opacity: 0 }}
                                                    className="fixed inset-0 z-[-1]"
                                                    onClick={() => setShowResults(false)}
                                                />
                                                <motion.div 
                                                    initial={{ opacity: 0, y: 10, scale: 0.98 }}
                                                    animate={{ opacity: 1, y: 0, scale: 1 }}
                                                    exit={{ opacity: 0, y: 10, scale: 0.98 }}
                                                    className="absolute top-full left-0 right-0 mt-2 bg-[#1c1c1e] border border-white/10 rounded-2xl shadow-2xl overflow-hidden z-30"
                                                >
                                                    <div className="max-h-80 overflow-y-auto custom-scrollbar p-2">
                                                        {searchResults.map((movie) => (
                                                            <button
                                                                key={movie.id}
                                                                type="button"
                                                                onClick={() => handleSelectMovie(movie)}
                                                                className="w-full flex items-center gap-4 p-3 hover:bg-white/5 rounded-xl transition-all text-left group"
                                                            >
                                                                <div className="w-12 h-16 rounded-lg overflow-hidden bg-zinc-800 flex-shrink-0 border border-white/5">
                                                                    {movie.posterUrl ? (
                                                                        <img src={movie.posterUrl} alt="" className="w-full h-full object-cover" />
                                                                    ) : (
                                                                        <div className="w-full h-full flex items-center justify-center"><Film className="w-5 h-5 text-zinc-700" /></div>
                                                                    )}
                                                                </div>
                                                                <div className="flex-1 min-w-0">
                                                                    <h4 className="text-sm font-bold text-white truncate group-hover:text-[#e50914] transition-colors">{movie.title}</h4>
                                                                    <div className="flex items-center gap-2 mt-1">
                                                                        <span className="text-[10px] bg-white/5 px-1.5 py-0.5 rounded text-zinc-500 font-bold uppercase">{movie.mediaType}</span>
                                                                        <span className="text-xs text-zinc-500 font-medium">{movie.releaseDate?.split('-')[0]}</span>
                                                                    </div>
                                                                </div>
                                                                <Plus className="w-5 h-5 text-zinc-700 opacity-0 group-hover:opacity-100 transition-opacity" />
                                                            </button>
                                                        ))}
                                                    </div>
                                                </motion.div>
                                            </>
                                        )}
                                    </AnimatePresence>
                                </div>
                            </div>
                        )}

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-h-[60vh] overflow-y-auto pr-4 custom-scrollbar">
                            {/* Basic Info */}
                            <div className="space-y-6">
                                <div className="space-y-4">
                                    <h3 className="text-[10px] uppercase tracking-widest text-[#e50914] font-black">Thông tin cơ bản</h3>
                                    
                                    <div className="space-y-2">
                                        <label className="text-xs font-bold text-zinc-400">Tiêu đề phim *</label>
                                        <input 
                                            required
                                            name="title"
                                            value={formData.title}
                                            onChange={handleChange}
                                            className="w-full bg-white/5 border border-white/5 rounded-xl py-3 px-4 text-sm focus:outline-none focus:ring-1 focus:ring-[#e50914]/50 focus:bg-white/10 transition-all"
                                            placeholder="Ví dụ: Người Lạ Trong Thành Phố"
                                        />
                                    </div>

                                    <div className="space-y-2">
                                        <label className="text-xs font-bold text-zinc-400">Tiêu đề gốc</label>
                                        <input 
                                            name="originalTitle"
                                            value={formData.originalTitle ?? ''}
                                            onChange={handleChange}
                                            className="w-full bg-white/5 border border-white/5 rounded-xl py-3 px-4 text-sm focus:outline-none focus:ring-1 focus:ring-[#e50914]/50 focus:bg-white/10 transition-all"
                                            placeholder="Ví dụ: Stranger in the City"
                                        />
                                    </div>

                                    <div className="grid grid-cols-2 gap-4">
                                        <div className="space-y-2">
                                            <label className="text-xs font-bold text-zinc-400">Loại Media</label>
                                            <select 
                                                name="mediaType"
                                                value={formData.mediaType}
                                                onChange={handleChange}
                                                className="w-full bg-white/5 border border-white/5 rounded-xl py-3 px-4 text-sm focus:outline-none focus:ring-1 focus:ring-[#e50914]/50 focus:bg-white/10 transition-all appearance-none"
                                            >
                                                <option value="MOVIE">Movie (Phim lẻ)</option>
                                                <option value="TV">TV Series (Phim bộ)</option>
                                            </select>
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-xs font-bold text-zinc-400 font-mono">Order (Thứ tự)</label>
                                            <input 
                                                type="number"
                                                name="order"
                                                value={formData.order}
                                                onChange={handleChange}
                                                className="w-full bg-white/5 border border-white/5 rounded-xl py-3 px-4 text-sm focus:outline-none focus:ring-1 focus:ring-[#e50914]/50 focus:bg-white/10 transition-all"
                                            />
                                        </div>
                                    </div>
                                </div>

                                <div className="space-y-4">
                                    <h3 className="text-[10px] uppercase tracking-widest text-[#e50914] font-black">Routing & Metadata</h3>
                                    
                                    <div className="grid grid-cols-2 gap-4">
                                        <div className="space-y-2">
                                            <label className="text-xs font-bold text-zinc-400 flex items-center gap-1.5">
                                                <Hash className="w-3.5 h-3.5" /> Slug (KKPhim)
                                            </label>
                                            <input 
                                                name="slug"
                                                value={formData.slug ?? ''}
                                                onChange={handleChange}
                                                className="w-full bg-white/5 border border-white/5 rounded-xl py-3 px-4 text-sm focus:outline-none focus:ring-1 focus:ring-[#e50914]/50 focus:bg-white/10 transition-all text-[#e50914]/80"
                                                placeholder="nguoi-la-truyen"
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-xs font-bold text-zinc-400 flex items-center gap-1.5 font-mono">
                                                <Info className="w-3.5 h-3.5" /> TMDB ID
                                            </label>
                                            <input 
                                                name="externalId"
                                                value={formData.externalId ?? ''}
                                                onChange={handleChange}
                                                className="w-full bg-white/5 border border-white/5 rounded-xl py-3 px-4 text-sm focus:outline-none focus:ring-1 focus:ring-[#e50914]/50 focus:bg-white/10 transition-all"
                                                placeholder="10293"
                                            />
                                        </div>
                                    </div>
                                    
                                    <div className="space-y-2">
                                        <label className="text-xs font-bold text-zinc-400 flex items-center gap-1.5">
                                            <Star className="w-3.5 h-3.5" /> Rating (IMDB/TMDB)
                                        </label>
                                        <input 
                                            type="number"
                                            step="0.1"
                                            name="rating"
                                            value={formData.rating ?? 0}
                                            onChange={handleChange}
                                            className="w-full bg-white/5 border border-white/5 rounded-xl py-3 px-4 text-sm focus:outline-none focus:ring-1 focus:ring-[#e50914]/50 focus:bg-white/10 transition-all font-mono"
                                        />
                                    </div>

                                    <div className="space-y-2">
                                        <label className="text-xs font-bold text-zinc-400 flex items-center gap-1.5">
                                            <Clock className="w-3.5 h-3.5" /> Thời lượng (phút)
                                        </label>
                                        <input 
                                            type="number"
                                            name="duration"
                                            value={formData.duration ?? 0}
                                            onChange={handleChange}
                                            className="w-full bg-white/5 border border-white/5 rounded-xl py-3 px-4 text-sm focus:outline-none focus:ring-1 focus:ring-[#e50914]/50 focus:bg-white/10 transition-all font-mono"
                                        />
                                    </div>

                                    <div className="space-y-2">
                                        <label className="text-xs font-bold text-zinc-400">Tập hiện tại</label>
                                        <input 
                                            name="episodeCurrent"
                                            value={formData.episodeCurrent ?? ''}
                                            onChange={handleChange}
                                            className="w-full bg-white/5 border border-white/5 rounded-xl py-3 px-4 text-sm focus:outline-none focus:ring-1 focus:ring-[#e50914]/50 focus:bg-white/10 transition-all"
                                            placeholder="Tập 12, Hoàn tất, ..."
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-xs font-bold text-zinc-400">Chất lượng</label>
                                        <input 
                                            name="quality"
                                            value={formData.quality ?? ''}
                                            onChange={handleChange}
                                            className="w-full bg-white/5 border border-white/5 rounded-xl py-3 px-4 text-sm focus:outline-none focus:ring-1 focus:ring-[#e50914]/50 focus:bg-white/10 transition-all"
                                            placeholder="FHD, HD, CAM..."
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-xs font-bold text-zinc-400">Ngôn ngữ</label>
                                        <input 
                                            name="lang"
                                            value={formData.lang ?? ''}
                                            onChange={handleChange}
                                            className="w-full bg-white/5 border border-white/5 rounded-xl py-3 px-4 text-sm focus:outline-none focus:ring-1 focus:ring-[#e50914]/50 focus:bg-white/10 transition-all"
                                            placeholder="Vietsub, Lồng Tiếng..."
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-xs font-bold text-zinc-400">Năm phát hành (VD: 2024)</label>
                                        <input 
                                            type="text"
                                            name="releaseDate"
                                            value={formData.releaseDate ?? ''}
                                            onChange={handleChange}
                                            className="w-full bg-white/5 border border-white/5 rounded-xl py-3 px-4 text-sm focus:outline-none focus:ring-1 focus:ring-[#e50914]/50 focus:bg-white/10 transition-all font-mono"
                                            placeholder="2024"
                                        />
                                    </div>

                                    <div className="space-y-2">
                                        <label className="text-xs font-bold text-zinc-400">Thể loại (Ngăn cách bằng dấu phẩy)</label>
                                        <input 
                                            value={formData.genres?.join(', ')}
                                            onChange={handleGenresChange}
                                            className="w-full bg-white/5 border border-white/5 rounded-xl py-3 px-4 text-sm focus:outline-none focus:ring-1 focus:ring-[#e50914]/50 focus:bg-white/10 transition-all"
                                            placeholder="Hành động, Viễn tưởng, Kịch tính"
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* Assets & Visuals */}
                            <div className="space-y-6">
                                <div className="space-y-4">
                                    <h3 className="text-[10px] uppercase tracking-widest text-[#e50914] font-black">Assets & Media</h3>
                                    
                                    <div className="space-y-2">
                                        <label className="text-xs font-bold text-zinc-400 flex items-center gap-1.5">
                                            <ImageIcon className="w-3.5 h-3.5" /> Backdrop URL
                                        </label>
                                        <input 
                                            name="backdropUrl"
                                            value={formData.backdropUrl ?? ''}
                                            onChange={handleChange}
                                            className="w-full bg-white/5 border border-white/5 rounded-xl py-3 px-4 text-xs focus:outline-none focus:ring-1 focus:ring-[#e50914]/50 focus:bg-white/10 transition-all"
                                        />
                                    </div>

                                    <div className="space-y-2">
                                        <label className="text-xs font-bold text-zinc-400 flex items-center gap-1.5">
                                            <ImageIcon className="w-3.5 h-3.5" /> Poster URL
                                        </label>
                                        <input 
                                            name="posterUrl"
                                            value={formData.posterUrl ?? ''}
                                            onChange={handleChange}
                                            className="w-full bg-white/5 border border-white/5 rounded-xl py-3 px-4 text-xs focus:outline-none focus:ring-1 focus:ring-[#e50914]/50 focus:bg-white/10 transition-all"
                                        />
                                    </div>

                                    <div className="space-y-2">
                                        <label className="text-xs font-bold text-zinc-400 flex items-center gap-1.5">
                                            <ImageIcon className="w-3.5 h-3.5" /> Logo URL (PNG)
                                        </label>
                                        <input 
                                            name="logoUrl"
                                            value={formData.logoUrl ?? ''}
                                            onChange={handleChange}
                                            className="w-full bg-white/5 border border-white/5 rounded-xl py-3 px-4 text-xs focus:outline-none focus:ring-1 focus:ring-[#e50914]/50 focus:bg-white/10 transition-all"
                                        />
                                    </div>

                                    <div className="space-y-2">
                                        <label className="text-xs font-bold text-zinc-400 flex items-center gap-1.5">
                                            <Video className="w-3.5 h-3.5" /> Trailer URL (Youtube)
                                        </label>
                                        <input 
                                            name="trailerUrl"
                                            value={formData.trailerUrl ?? ''}
                                            onChange={handleChange}
                                            className="w-full bg-white/5 border border-white/5 rounded-xl py-3 px-4 text-xs focus:outline-none focus:ring-1 focus:ring-[#e50914]/50 focus:bg-white/10 transition-all"
                                        />
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <label className="text-xs font-bold text-zinc-400">Mô tả ngắn</label>
                                    <textarea 
                                        name="description"
                                        value={formData.description ?? ''}
                                        onChange={handleChange}
                                        rows={4}
                                        className="w-full bg-white/5 border border-white/5 rounded-xl py-3 px-4 text-sm focus:outline-none focus:ring-1 focus:ring-[#e50914]/50 focus:bg-white/10 transition-all resize-none"
                                        placeholder="Tóm tắt nội dung phim..."
                                    />
                                </div>

                                <label className="flex items-center gap-4 p-4 bg-white/[0.02] border border-white/5 rounded-2xl cursor-pointer hover:bg-white/5 transition-all group">
                                    <div className="relative w-11 h-6 shrink-0">
                                        <input 
                                            type="checkbox"
                                            name="isActive"
                                            checked={formData.isActive}
                                            onChange={handleCheckboxChange}
                                            className="sr-only peer"
                                        />
                                        <div className={cn(
                                            "absolute inset-0 rounded-full transition-all duration-300 shadow-inner",
                                            formData.isActive ? "bg-[#e50914]" : "bg-zinc-800"
                                        )} />
                                        <div className={cn(
                                            "absolute top-1 left-1 w-4 h-4 bg-white rounded-full transition-all duration-300 shadow-md",
                                            formData.isActive ? "translate-x-5" : "translate-x-0"
                                        )} />
                                    </div>
                                    <span className="text-sm font-bold text-zinc-400 group-hover:text-white transition-colors">Hiển thị trên trang chủ</span>
                                </label>
                            </div>
                        </div>

                        {/* Modal Footer Actions */}
                        <div className="mt-10 flex items-center justify-end gap-3 pt-6 border-t border-white/5">
                            <button 
                                type="button"
                                onClick={onClose}
                                className="px-6 py-2.5 bg-white/5 hover:bg-white/10 text-zinc-400 hover:text-white font-bold text-sm rounded-xl transition-all"
                            >
                                Hủy bỏ
                            </button>
                            <button 
                                type="submit"
                                disabled={isLoading}
                                className="flex items-center gap-2 px-8 py-2.5 bg-[#e50914] hover:bg-[#b90710] text-white font-bold text-sm rounded-xl transition-all shadow-lg shadow-[#e50914]/20 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                                <span>{banner ? 'Lưu thay đổi' : 'Tạo Banner'}</span>
                            </button>
                        </div>
                    </form>
                </motion.div>
            </div>
        </AnimatePresence>
    );
}
