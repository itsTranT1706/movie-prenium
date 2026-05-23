'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Search, Loader2, Filter, ChevronRight, Check, Plus, Film, Trash2, Save, AlertCircle } from 'lucide-react';
import { apiClient } from '@/shared/lib/api';
import { toast } from 'sonner';
import { cn } from '@/shared/lib/utils';
import { Movie } from '@/types';

interface CuratedMovieBatchAddModalProps {
    isOpen: boolean;
    onClose: () => void;
    listKey: string;
    onSuccess: () => void;
}

const GENRES = [
    { label: 'Hành Động', slug: 'hanh-dong' },
    { label: 'Cổ Trang', slug: 'co-trang' },
    { label: 'Chiến Tranh', slug: 'chien-tranh' },
    { label: 'Viễn Tưởng', slug: 'vien-tuong' },
    { label: 'Kinh Dị', slug: 'kinh-di' },
    { label: 'Tài Liệu', slug: 'tai-lieu' },
    { label: 'Bí Ẩn', slug: 'bi-an' },
    { label: 'Phim Hài', slug: 'phim-hai' },
    { label: 'Tâm Lý', slug: 'tam-ly' },
    { label: 'Gia Đình', slug: 'gia-dinh' },
    { label: 'Học Đường', slug: 'hoc-duong' },
    { label: 'Kịch Tính', slug: 'kich-tinh' },
    { label: 'Kinh Điển', slug: 'kinh-dien' },
];

const COUNTRIES = [
    { label: 'Trung Quốc', slug: 'trung-quoc' },
    { label: 'Hàn Quốc', slug: 'han-quoc' },
    { label: 'Âu Mỹ', slug: 'au-my' },
    { label: 'Nhật Bản', slug: 'nhat-ban' },
    { label: 'Thái Lan', slug: 'thai-lan' },
    { label: 'Hồng Kông', slug: 'hong-kong' },
    { label: 'Đài Loan', slug: 'dai-loan' },
    { label: 'Việt Nam', slug: 'viet-nam' },
];

const TYPES = [
    { label: 'Phim Bộ', slug: 'phim-bo' },
    { label: 'Phim Lẻ', slug: 'phim-le' },
    { label: 'Hoạt Hình', slug: 'hoat-hinh' },
    { label: 'TV Shows', slug: 'tv-shows' },
];

export function CuratedMovieBatchAddModal({ isOpen, onClose, listKey, onSuccess }: CuratedMovieBatchAddModalProps) {
    const [isLoading, setIsLoading] = useState(false);
    const [isSearching, setIsSearching] = useState(false);
    const [searchResults, setSearchResults] = useState<Movie[]>([]);
    const [selectedMovies, setSelectedMovies] = useState<Movie[]>([]);
    
    // Filters
    const [filters, setFilters] = useState({
        search: '',
        genre: '',
        country: '',
        type: '',
        page: 1
    });

    const handleSearch = async (e?: React.FormEvent) => {
        if (e) e.preventDefault();
        setIsSearching(true);
        try {
            const response = await apiClient.filterMovies({
                search: filters.search || undefined,
                genres: filters.genre ? [filters.genre] : undefined,
                countries: filters.country ? [filters.country] : undefined,
                type: filters.type || undefined,
                page: filters.page,
                limit: 20
            });
            
            if (response.success && response.data) {
                setSearchResults(response.data);
            }
        } catch (error) {
            toast.error('Lỗi khi tìm kiếm phim');
        } finally {
            setIsSearching(false);
        }
    };

    // Auto search when filters change (except text search)
    useEffect(() => {
        if (isOpen) {
            handleSearch();
        }
    }, [filters.genre, filters.country, filters.type, filters.page, isOpen]);

    const toggleSelect = (movie: Movie) => {
        const isSelected = selectedMovies.some(m => m.id === movie.id);
        if (isSelected) {
            setSelectedMovies(prev => prev.filter(m => m.id !== movie.id));
        } else {
            setSelectedMovies(prev => [...prev, movie]);
        }
    };

    const [batchCategory, setBatchCategory] = useState('');

    const handleBulkSubmit = async () => {
        if (selectedMovies.length === 0) return;
        
        setIsLoading(true);
        try {
            const moviesToAdd = selectedMovies.map(m => ({
                title: m.title,
                originalTitle: m.originalTitle || '',
                slug: m.slug,
                externalId: m.externalId || m.slug,
                mediaType: m.mediaType === 'tv' ? 'TV' : 'MOVIE',
                description: m.description || '',
                posterUrl: m.posterUrl || '',
                backdropUrl: m.backdropUrl || '',
                logoUrl: m.logoUrl || '',
                rating: m.rating || 0,
                genres: m.genres || [],
                isActive: true,
                listKey: listKey,
                category: batchCategory || undefined
            }));

            const response = await apiClient.request<{ addedCount: number; skippedCount: number }>('/curated-movies/bulk', {
                method: 'POST',
                body: JSON.stringify({ movies: moviesToAdd })
            });

            if (response.success && response.data) {
                const { addedCount, skippedCount } = response.data;
                if (addedCount > 0) {
                    toast.success(`Đã thêm ${addedCount} phim mới.${skippedCount > 0 ? ` (Bỏ qua ${skippedCount} phim đã có)` : ''}`);
                } else if (skippedCount > 0) {
                    toast.info(`Tất cả ${skippedCount} phim này đều đã có trong danh sách.`);
                }
                setSelectedMovies([]);
                setBatchCategory('');
                onSuccess();
            } else {
                toast.error('Lỗi: ' + response.error);
            }
        } catch (error) {
            toast.error('Đã xảy ra lỗi khi thêm hàng loạt');
        } finally {
            setIsLoading(false);
        }
    };

    if (!isOpen) return null;

    return (
        <AnimatePresence>
            <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
                <motion.div 
                    initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                    onClick={onClose}
                    className="fixed inset-0 bg-black/80 backdrop-blur-md" 
                />
                
                <motion.div
                    initial={{ opacity: 0, scale: 0.95, y: 20 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95, y: 20 }}
                    className="relative w-full max-w-6xl h-[90vh] bg-[#0a0a0b] border border-white/5 rounded-[2.5rem] shadow-2xl overflow-hidden flex flex-col"
                >
                    {/* Header */}
                    <div className="flex items-center justify-between px-10 py-8 border-b border-white/5">
                        <div className="flex items-center gap-4">
                            <div className="w-12 h-12 bg-[#e50914]/10 rounded-2xl flex items-center justify-center">
                                <Plus className="w-6 h-6 text-[#e50914]" />
                            </div>
                            <div>
                                <h2 className="text-2xl font-black text-white tracking-tight">Thêm Phim Hàng Loạt</h2>
                                <p className="text-zinc-500 text-xs font-bold uppercase tracking-widest mt-1">Danh sách: <span className="text-white/80">{listKey}</span></p>
                            </div>
                        </div>
                        <button onClick={onClose} className="p-3 bg-white/5 hover:bg-white/10 text-zinc-500 hover:text-white rounded-2xl transition-all"><X className="w-6 h-6" /></button>
                    </div>

                    <div className="flex-1 flex overflow-hidden">
                        {/* Left: Filters & Search Results */}
                        <div className="flex-1 flex flex-col border-r border-white/5 overflow-hidden">
                            {/* Filter Bar */}
                            <div className="p-6 bg-white/[0.01] border-b border-white/5 space-y-4">
                                <form onSubmit={handleSearch} className="flex gap-3">
                                    <div className="relative flex-1">
                                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                                        <input 
                                            type="text" 
                                            placeholder="Tìm tên phim..."
                                            value={filters.search}
                                            onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value }))}
                                            className="w-full bg-white/5 border border-white/10 rounded-2xl py-3.5 pl-12 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-[#e50914]/30 transition-all font-medium text-white"
                                        />
                                    </div>
                                    <button type="submit" className="px-6 bg-[#e50914] text-white font-bold rounded-2xl hover:bg-[#b20710] transition-colors shadow-lg shadow-[#e50914]/10">Tìm kiếm</button>
                                </form>

                                <div className="flex flex-wrap gap-2">
                                    <select 
                                        value={filters.type} 
                                        onChange={(e) => setFilters(prev => ({ ...prev, type: e.target.value, page: 1 }))}
                                        className="bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-xs font-bold text-zinc-400 focus:outline-none focus:ring-1 focus:ring-[#e50914]/50"
                                    >
                                        <option value="">Tất cả loại</option>
                                        {TYPES.map(t => <option key={t.slug} value={t.slug}>{t.label}</option>)}
                                    </select>

                                    <select 
                                        value={filters.genre} 
                                        onChange={(e) => setFilters(prev => ({ ...prev, genre: e.target.value, page: 1 }))}
                                        className="bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-xs font-bold text-zinc-400 focus:outline-none focus:ring-1 focus:ring-[#e50914]/50"
                                    >
                                        <option value="">Thể loại</option>
                                        {GENRES.map(g => <option key={g.slug} value={g.slug}>{g.label}</option>)}
                                    </select>

                                    <select 
                                        value={filters.country} 
                                        onChange={(e) => setFilters(prev => ({ ...prev, country: e.target.value, page: 1 }))}
                                        className="bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-xs font-bold text-zinc-400 focus:outline-none focus:ring-1 focus:ring-[#e50914]/50"
                                    >
                                        <option value="">Quốc gia</option>
                                        {COUNTRIES.map(c => <option key={c.slug} value={c.slug}>{c.label}</option>)}
                                    </select>

                                    <button 
                                        onClick={() => setFilters({ search: '', genre: '', country: '', type: '', page: 1 })}
                                        className="px-4 py-2 bg-white/5 hover:bg-white/10 rounded-xl text-xs font-bold text-zinc-500 transition-colors"
                                    >Làm mới</button>
                                </div>
                            </div>

                            {/* Search Results Grid */}
                            <div className="flex-1 overflow-y-auto p-6 custom-scrollbar">
                                {isSearching ? (
                                    <div className="h-full flex flex-col items-center justify-center gap-4 text-zinc-500">
                                        <Loader2 className="w-10 h-10 animate-spin text-[#e50914]" />
                                        <p className="font-bold italic">Đang lọc phim từ API...</p>
                                    </div>
                                ) : searchResults.length === 0 ? (
                                    <div className="h-full flex flex-col items-center justify-center gap-4 text-zinc-600 italic">
                                        <Film className="w-12 h-12 opacity-20" />
                                        <p>Không tìm thấy phim nào khớp với bộ lọc.</p>
                                    </div>
                                ) : (
                                    <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                                        {searchResults.map((movie, index) => {
                                            const isSelected = selectedMovies.some(m => m.id === movie.id);
                                            return (
                                                <motion.div
                                                    key={`${movie.id}-${index}`}
                                                    whileHover={{ scale: 1.02 }}
                                                    whileTap={{ scale: 0.98 }}
                                                    onClick={() => toggleSelect(movie)}
                                                    className={cn(
                                                        "group relative aspect-[2/3] rounded-2xl overflow-hidden border transition-all cursor-pointer",
                                                        isSelected ? "border-[#e50914] ring-2 ring-[#e50914]/50" : "border-white/5 grayscale-[0.5] hover:grayscale-0"
                                                    )}
                                                >
                                                    <img src={movie.posterUrl} alt={movie.title} className="w-full h-full object-cover" />
                                                    <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent opacity-80" />
                                                    
                                                    {/* Checkbox overlay */}
                                                    <div className={cn(
                                                        "absolute top-3 right-3 w-6 h-6 rounded-lg flex items-center justify-center transition-all",
                                                        isSelected ? "bg-[#e50914] scale-110" : "bg-black/60 border border-white/20 group-hover:bg-black/80"
                                                    )}>
                                                        {isSelected && <Check className="w-4 h-4 text-white" />}
                                                    </div>

                                                    <div className="absolute bottom-0 left-0 right-0 p-4">
                                                        <h4 className="text-white text-xs font-black line-clamp-1 group-hover:text-[#e50914] transition-colors">{movie.title}</h4>
                                                        <p className="text-[10px] text-zinc-400 font-bold mt-0.5">{movie.releaseDate?.split('-')[0]} • {movie.lang}</p>
                                                    </div>
                                                </motion.div>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Right: Selected Draft List (The "Tray") */}
                        <div className="w-80 bg-white/[0.02] flex flex-col overflow-hidden">
                            <div className="p-6 border-b border-white/5 flex items-center justify-between">
                                <h3 className="font-black text-white text-sm tracking-widest uppercase italic">Phim đã chọn</h3>
                                <span className="bg-[#e50914] text-white text-[10px] font-black px-2 py-0.5 rounded-full">{selectedMovies.length}</span>
                            </div>

                            <div className="flex-1 overflow-y-auto p-4 space-y-2 custom-scrollbar">
                                {selectedMovies.length === 0 ? (
                                    <div className="h-full flex flex-col items-center justify-center gap-3 text-zinc-600 text-center px-4">
                                        <Plus className="w-8 h-8 opacity-10" />
                                        <p className="text-[10px] uppercase font-bold tracking-tighter">Chọn phim bên trái để thêm vào danh sách nháp</p>
                                    </div>
                                ) : (
                                    selectedMovies.map((movie, index) => (
                                        <div key={`${movie.id}-${index}`} className="flex items-center gap-3 p-2 bg-white/5 rounded-xl border border-white/5 group">
                                            <div className="w-10 h-14 bg-zinc-800 rounded-lg overflow-hidden flex-shrink-0">
                                                <img src={movie.posterUrl} alt="" className="w-full h-full object-cover" />
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <p className="text-[11px] font-bold text-white truncate">{movie.title}</p>
                                                <p className="text-[9px] text-zinc-500 font-mono mt-1">{movie.slug}</p>
                                            </div>
                                            <button 
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    setSelectedMovies(prev => prev.filter(m => m.id !== movie.id));
                                                }}
                                                className="p-1.5 text-zinc-600 hover:text-red-500 hover:bg-red-500/10 rounded-lg transition-all"
                                            >
                                                <Trash2 className="w-3.5 h-3.5" />
                                            </button>
                                        </div>
                                    ))
                                )}
                            </div>

                            <div className="p-6 border-t border-white/5 space-y-3">
                                {selectedMovies.length > 0 && (
                                    <div className="space-y-3 mb-2">
                                        <div className="flex items-start gap-2 p-3 bg-blue-500/10 border border-blue-500/20 rounded-xl">
                                            <AlertCircle className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
                                            <p className="text-[10px] text-blue-300/80 leading-relaxed italic">
                                                Hệ thống sẽ tự động tổng hợp đầy đủ thông tin sau khi lưu.
                                            </p>
                                        </div>

                                        <div className="space-y-2">
                                            <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest px-1">Phân loại quốc gia (Nếu cần)</label>
                                            <select 
                                                value={batchCategory}
                                                onChange={(e) => setBatchCategory(e.target.value)}
                                                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-xs font-bold text-white focus:outline-none focus:ring-1 focus:ring-[#e50914]/50 transition-all"
                                            >
                                                <option value="" className="bg-[#121214]">Không phân loại</option>
                                                <option value="KOREA" className="bg-[#121214]">🇰🇷 Phim Hàn Quốc</option>
                                                <option value="CHINA" className="bg-[#121214]">🇨🇳 Phim Trung Quốc</option>
                                                <option value="USUK" className="bg-[#121214]">🇺🇸 Phim Âu Mỹ</option>
                                            </select>
                                        </div>
                                    </div>
                                )}
                                <button 
                                    disabled={selectedMovies.length === 0 || isLoading}
                                    onClick={handleBulkSubmit}
                                    className="w-full flex items-center justify-center gap-2 py-4 bg-[#e50914] hover:bg-[#b20710] disabled:opacity-50 disabled:bg-zinc-800 text-white font-black text-sm rounded-2xl transition-all shadow-xl shadow-[#e50914]/20 active:scale-[0.98]"
                                >
                                    {isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
                                    <span>LƯU {selectedMovies.length} PHIM</span>
                                </button>
                            </div>
                        </div>
                    </div>
                </motion.div>
            </div>
        </AnimatePresence>
    );
}
