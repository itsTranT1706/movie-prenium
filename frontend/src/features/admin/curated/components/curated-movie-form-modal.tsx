'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Save, Loader2, Sparkles, Hash, Info, Image as ImageIcon, Star, Search, Film, Plus } from 'lucide-react';
import { apiClient } from '@/shared/lib/api';
import { AdminCuratedMovie } from './curated-movie-card';
import { toast } from 'sonner';
import { cn } from '@/shared/lib/utils';
import { Movie } from '@/types';
import { useDebounce } from 'react-use';

interface CuratedMovieFormModalProps {
    isOpen: boolean;
    onClose: () => void;
    movie: AdminCuratedMovie | null;
    listKey: string;
    onSuccess: () => void;
}

export function CuratedMovieFormModal({ isOpen, onClose, movie, listKey, onSuccess }: CuratedMovieFormModalProps) {
    const [isLoading, setIsLoading] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [searchResults, setSearchResults] = useState<Movie[]>([]);
    const [isSearching, setIsSearching] = useState(false);
    const [showResults, setShowResults] = useState(false);

    const [formData, setFormData] = useState<Partial<AdminCuratedMovie>>({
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
        order: 0,
        isActive: true,
        genres: [],
        listKey: listKey,
        ageRating: ''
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
                    setSearchResults(response.data.slice(0, 6));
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
        if (movie) {
            setFormData({
                ...movie,
                externalId: movie.externalId || '',
                slug: movie.slug || '',
                originalTitle: movie.originalTitle || '',
                description: movie.description || '',
                posterUrl: movie.posterUrl || '',
                backdropUrl: movie.backdropUrl || '',
                logoUrl: movie.logoUrl || '',
                trailerUrl: movie.trailerUrl || '',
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
                order: 0,
                isActive: true,
                genres: [],
                listKey: listKey,
                ageRating: ''
            });
        }
        setSearchQuery('');
        setSearchResults([]);
    }, [movie, isOpen, listKey]);

    const handleSelectMovie = async (selectedMovie: Movie) => {
        if (!selectedMovie.slug) {
            toast.error('Phim này không có slug để lấy chi tiết');
            return;
        }

        setIsSearching(true);
        try {
            setFormData((prev: Partial<AdminCuratedMovie>) => ({
                ...prev,
                title: selectedMovie.title,
                mediaType: selectedMovie.mediaType === 'tv' ? 'TV' : 'MOVIE',
                slug: selectedMovie.slug,
                externalId: selectedMovie.externalId || '',
                posterUrl: selectedMovie.posterUrl || '',
                backdropUrl: selectedMovie.backdropUrl || '',
            }));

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
                    genres: movieData.genres || prev.genres,
                    ageRating: movieData.ageRating || prev.ageRating || ''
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
        const { name, value, type } = e.target;
        setFormData((prev: Partial<AdminCuratedMovie>) => ({
            ...prev,
            [name]: type === 'number' ? parseFloat(value) : value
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
                    <div className="flex items-center justify-between px-8 py-6 border-b border-white/5 bg-white/[0.02]">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-[#e50914]/10 rounded-xl">
                                <Sparkles className="w-5 h-5 text-[#e50914]" />
                            </div>
                            <div>
                                <h2 className="text-xl font-bold text-white leading-tight">
                                    {movie ? 'Chỉnh sửa Phim' : 'Thêm Phim Vào Danh Sách'}
                                </h2>
                                <p className="text-zinc-500 text-xs font-medium uppercase tracking-wider">{listKey}</p>
                            </div>
                        </div>
                        <button onClick={onClose} className="p-2 text-zinc-500 hover:text-white rounded-full transition-all"><X className="w-6 h-6" /></button>
                    </div>

                    <form onSubmit={handleSubmit} className="p-8">
                        {!movie && (
                            <div className="mb-8 relative z-20">
                                <label className="text-xs font-black uppercase tracking-widest text-[#e50914] mb-3 block italic">Công cụ tìm kiếm</label>
                                <div className="relative group">
                                    <div className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500 group-focus-within:text-[#e50914] transition-colors">
                                        {isSearching ? <Loader2 className="w-5 h-5 animate-spin" /> : <Search className="w-5 h-5" />}
                                    </div>
                                    <input 
                                        type="text"
                                        value={searchQuery}
                                        onChange={(e) => setSearchQuery(e.target.value)}
                                        onFocus={() => searchQuery.length >= 2 && setShowResults(true)}
                                        placeholder="Tìm phim để tự động điền dữ liệu..."
                                        className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 pl-12 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-[#e50914]/30 focus:bg-white/10 transition-all font-medium"
                                    />
                                    
                                    <AnimatePresence>
                                        {showResults && searchResults.length > 0 && (
                                            <motion.div 
                                                initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 10 }}
                                                className="absolute top-full left-0 right-0 mt-2 bg-[#1c1c1e] border border-white/10 rounded-2xl shadow-2xl overflow-hidden z-30 p-2"
                                            >
                                                {searchResults.map((m) => (
                                                    <button
                                                        key={m.id} type="button" onClick={() => handleSelectMovie(m)}
                                                        className="w-full flex items-center gap-4 p-3 hover:bg-white/5 rounded-xl transition-all text-left group"
                                                    >
                                                        <div className="w-10 h-14 rounded overflow-hidden bg-zinc-800 flex-shrink-0 border border-white/5">
                                                            {m.posterUrl ? <img src={m.posterUrl} alt="" className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center"><Film className="w-4 h-4 text-zinc-700" /></div>}
                                                        </div>
                                                        <div className="flex-1 min-w-0">
                                                            <h4 className="text-sm font-bold text-white truncate group-hover:text-[#e50914]">{m.title}</h4>
                                                            <div className="flex items-center gap-2 mt-1">
                                                                <span className="text-[10px] bg-white/5 px-1.5 py-0.5 rounded text-zinc-500 font-bold uppercase">{m.mediaType}</span>
                                                                <span className="text-xs text-zinc-500">{m.releaseDate?.split('-')[0]}</span>
                                                            </div>
                                                        </div>
                                                        <Plus className="w-4 h-4 text-zinc-700 group-hover:text-[#e50914] transition-colors" />
                                                    </button>
                                                ))}
                                            </motion.div>
                                        )}
                                    </AnimatePresence>
                                </div>
                            </div>
                        )}

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-h-[50vh] overflow-y-auto pr-4 custom-scrollbar">
                            <div className="space-y-4">
                                <h3 className="text-[10px] uppercase tracking-widest text-[#e50914] font-black">Thông tin chung</h3>
                                <div className="space-y-2">
                                    <label className="text-xs font-bold text-zinc-400 font-mono italic px-2">Tiêu đề *</label>
                                    <input required name="title" value={formData.title || ''} onChange={handleChange} className="w-full bg-white/5 border border-white/5 rounded-xl py-3 px-4 text-sm focus:outline-none focus:ring-1 focus:ring-[#e50914]/50 transition-all" />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-xs font-bold text-zinc-400 font-mono italic px-2">Tiêu đề gốc</label>
                                    <input name="originalTitle" value={formData.originalTitle || ''} onChange={handleChange} className="w-full bg-white/5 border border-white/5 rounded-xl py-3 px-4 text-sm focus:outline-none focus:ring-1 focus:ring-[#e50914]/50 transition-all" />
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <label className="text-xs font-bold text-zinc-400 font-mono italic px-2">Loại</label>
                                        <select name="mediaType" value={formData.mediaType} onChange={handleChange} className="w-full bg-white/5 border border-white/5 rounded-xl py-3 px-4 text-sm focus:outline-none appearance-none">
                                            <option value="MOVIE">Movie</option>
                                            <option value="TV">TV Show</option>
                                        </select>
                                    </div>
                                    <div className="space-y-2">
                                         <label className="text-xs font-bold text-zinc-400 font-mono italic px-2">Độ tuổi (VD: 16+)</label>
                                         <input name="ageRating" value={formData.ageRating || ''} onChange={handleChange} className="w-full bg-white/5 border border-white/5 rounded-xl py-3 px-4 text-sm focus:outline-none font-mono" placeholder="T16, 18+..." />
                                    </div>
                                    <div className="space-y-2">
                                         <label className="text-xs font-bold text-zinc-400 font-mono italic px-2">Rating</label>
                                         <input type="number" step="0.1" name="rating" value={formData.rating ?? 0} onChange={handleChange} className="w-full bg-white/5 border border-white/5 rounded-xl py-3 px-4 text-sm focus:outline-none font-mono" />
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
                                    <label className="text-xs font-bold text-zinc-400 font-mono italic px-2 text-[10px]">Trailer URL (YouTube ID or full URL)</label>
                                    <input name="trailerUrl" value={formData.trailerUrl || ''} onChange={handleChange} className="w-full bg-white/5 border border-white/5 rounded-xl py-2 px-4 text-[10px] font-mono" />
                                </div>
                            </div>
                        </div>

                        <div className="mt-10 flex items-center justify-end gap-3 pt-6 border-t border-white/5">
                            <button type="button" onClick={onClose} className="px-6 py-2.5 bg-white/5 hover:bg-white/10 text-zinc-400 font-bold text-sm rounded-xl transition-all">Hủy</button>
                            <button type="submit" disabled={isLoading} className="flex items-center gap-2 px-8 py-2.5 bg-[#e50914] text-white font-bold text-sm rounded-xl transition-all shadow-lg active:scale-[0.98] disabled:opacity-50">
                                {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                                <span>Lưu</span>
                            </button>
                        </div>
                    </form>
                </motion.div>
            </div>
        </AnimatePresence>
    );
}
