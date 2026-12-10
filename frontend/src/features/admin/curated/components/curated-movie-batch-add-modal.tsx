'use client';

import React, { useState, useEffect } from 'react';
import { X, Search, Loader2, Check, Trash2, Save } from 'lucide-react';
import { apiClient } from '@/shared/lib/api';
import { toast } from 'sonner';
import { cn } from '@/shared/lib/utils';
import { adminButton, adminField } from '@/features/admin/components/admin-ui';
import { Movie } from '@/types';

interface CuratedMovieBatchAddModalProps {
    isOpen: boolean;
    onClose: () => void;
    listKey: string;
    onSuccess: () => void;
}

const GENRES = [
    { label: 'Hành động', slug: 'hanh-dong' },
    { label: 'Cổ trang', slug: 'co-trang' },
    { label: 'Chiến tranh', slug: 'chien-tranh' },
    { label: 'Viễn tưởng', slug: 'vien-tuong' },
    { label: 'Kinh dị', slug: 'kinh-di' },
    { label: 'Tài liệu', slug: 'tai-lieu' },
    { label: 'Bí ẩn', slug: 'bi-an' },
    { label: 'Phim hài', slug: 'phim-hai' },
    { label: 'Tâm lý', slug: 'tam-ly' },
    { label: 'Gia đình', slug: 'gia-dinh' },
    { label: 'Học đường', slug: 'hoc-duong' },
    { label: 'Kịch tính', slug: 'kich-tinh' },
    { label: 'Kinh điển', slug: 'kinh-dien' },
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
    { label: 'Phim bộ', slug: 'phim-bo' },
    { label: 'Phim lẻ', slug: 'phim-le' },
    { label: 'Hoạt hình', slug: 'hoat-hinh' },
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

    const filterSelect = cn(adminField.select, 'w-auto min-w-[140px]');

    return (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
            <div onClick={onClose} className="absolute inset-0 bg-black/70 admin-fade-in" />

            <div
                role="dialog"
                aria-modal="true"
                className="relative w-full max-w-6xl h-[90dvh] bg-admin-card border border-admin-line rounded-2xl shadow-[0_24px_64px_rgba(0,0,0,0.5)] overflow-hidden flex flex-col admin-rise-in"
            >
                {/* Header */}
                <div className="flex items-start justify-between gap-4 px-6 pt-5 pb-4 border-b border-admin-line">
                    <div className="min-w-0">
                        <h2 className="text-base font-medium text-admin-text">Thêm nhiều phim</h2>
                        <p className="mt-1 text-sm text-admin-muted">
                            Vào mục <span className="font-admin-mono">{listKey}</span>
                        </p>
                    </div>
                    <button onClick={onClose} className={cn(adminButton.icon, '-mr-2')} aria-label="Đóng">
                        <X className="w-[18px] h-[18px]" strokeWidth={1.5} />
                    </button>
                </div>

                <div className="flex-1 flex overflow-hidden">
                    {/* Left: Filters & Search Results */}
                    <div className="flex-1 flex flex-col border-r border-admin-line overflow-hidden">
                        {/* Filter Bar */}
                        <div className="px-6 py-4 border-b border-admin-line space-y-3">
                            <form onSubmit={handleSearch} className="flex gap-2">
                                <div className="relative flex-1">
                                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-admin-muted pointer-events-none" strokeWidth={1.5} />
                                    <input
                                        type="text"
                                        placeholder="Tên phim"
                                        value={filters.search}
                                        onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value }))}
                                        className={cn(adminField.input, 'pl-9')}
                                    />
                                </div>
                                <button type="submit" className={adminButton.secondary}>Tìm</button>
                            </form>

                            <div className="flex flex-wrap gap-2">
                                <select
                                    value={filters.type}
                                    onChange={(e) => setFilters(prev => ({ ...prev, type: e.target.value, page: 1 }))}
                                    className={filterSelect}
                                    aria-label="Loại phim"
                                >
                                    <option value="">Tất cả loại</option>
                                    {TYPES.map(t => <option key={t.slug} value={t.slug}>{t.label}</option>)}
                                </select>

                                <select
                                    value={filters.genre}
                                    onChange={(e) => setFilters(prev => ({ ...prev, genre: e.target.value, page: 1 }))}
                                    className={filterSelect}
                                    aria-label="Thể loại"
                                >
                                    <option value="">Thể loại</option>
                                    {GENRES.map(g => <option key={g.slug} value={g.slug}>{g.label}</option>)}
                                </select>

                                <select
                                    value={filters.country}
                                    onChange={(e) => setFilters(prev => ({ ...prev, country: e.target.value, page: 1 }))}
                                    className={filterSelect}
                                    aria-label="Quốc gia"
                                >
                                    <option value="">Quốc gia</option>
                                    {COUNTRIES.map(c => <option key={c.slug} value={c.slug}>{c.label}</option>)}
                                </select>

                                <button
                                    onClick={() => setFilters({ search: '', genre: '', country: '', type: '', page: 1 })}
                                    className={adminButton.ghost}
                                >Xóa bộ lọc</button>
                            </div>
                        </div>

                        {/* Search Results Grid */}
                        <div className="flex-1 overflow-y-auto p-6 custom-scrollbar">
                            {isSearching ? (
                                <div className="h-full flex items-center justify-center gap-2 text-sm text-admin-muted">
                                    <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.5} />
                                    <span>Đang tìm phim</span>
                                </div>
                            ) : searchResults.length === 0 ? (
                                <div className="h-full flex items-center justify-center text-sm text-admin-muted">
                                    Không có phim khớp bộ lọc
                                </div>
                            ) : (
                                <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                                    {searchResults.map((movie, index) => {
                                        const isSelected = selectedMovies.some(m => m.id === movie.id);
                                        return (
                                            <button
                                                type="button"
                                                key={`${movie.id}-${index}`}
                                                onClick={() => toggleSelect(movie)}
                                                aria-pressed={isSelected}
                                                className="group text-left focus-visible:outline-none"
                                            >
                                                <div className={cn(
                                                    "relative aspect-[2/3] rounded-lg overflow-hidden border bg-admin-raised transition-colors duration-150 ease-admin",
                                                    isSelected
                                                        ? "border-admin-accent ring-1 ring-admin-accent"
                                                        : "border-admin-line group-hover:border-admin-secondary/40 group-focus-visible:border-admin-secondary"
                                                )}>
                                                    <img src={movie.posterUrl} alt={movie.title} className="w-full h-full object-cover" />

                                                    {/* Checkbox overlay */}
                                                    <span className={cn(
                                                        "absolute top-2 right-2 w-5 h-5 rounded-md flex items-center justify-center transition-colors duration-150 ease-admin",
                                                        isSelected ? "bg-admin-accent" : "bg-black/60 border border-white/20"
                                                    )}>
                                                        {isSelected && <Check className="w-3.5 h-3.5 text-white" strokeWidth={2} />}
                                                    </span>
                                                </div>
                                                <p className="mt-2 text-sm text-admin-text line-clamp-1">{movie.title}</p>
                                                <p className="mt-0.5 text-xs text-admin-muted">
                                                    <span className="font-admin-mono">{movie.releaseDate?.split('-')[0]}</span>
                                                    {movie.lang && <> · {movie.lang}</>}
                                                </p>
                                            </button>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Right: Selected Draft List (The "Tray") */}
                    <div className="w-80 bg-admin-page flex flex-col overflow-hidden">
                        <div className="h-14 px-5 border-b border-admin-line flex items-center justify-between">
                            <h3 className="text-sm font-medium text-admin-text">Đã chọn</h3>
                            <span className="font-admin-mono text-sm tabular-nums text-admin-secondary">{selectedMovies.length}</span>
                        </div>

                        <div className="flex-1 overflow-y-auto p-3 space-y-1 custom-scrollbar">
                            {selectedMovies.length === 0 ? (
                                <div className="h-full flex items-center justify-center text-center px-6 text-sm text-admin-muted">
                                    Chọn phim ở bên trái để đưa vào danh sách chờ lưu.
                                </div>
                            ) : (
                                selectedMovies.map((movie, index) => (
                                    <div key={`${movie.id}-${index}`} className="flex items-center gap-3 p-2 rounded-lg hover:bg-admin-card transition-colors duration-150 ease-admin">
                                        <div className="w-9 h-[54px] bg-admin-raised border border-admin-line rounded-md overflow-hidden flex-shrink-0">
                                            <img src={movie.posterUrl} alt="" className="w-full h-full object-cover" />
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <p className="text-sm text-admin-text truncate">{movie.title}</p>
                                            <p className="mt-0.5 font-admin-mono text-xs text-admin-muted truncate">{movie.slug}</p>
                                        </div>
                                        <button
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                setSelectedMovies(prev => prev.filter(m => m.id !== movie.id));
                                            }}
                                            className={cn(adminButton.icon, 'w-8 h-8 hover:text-admin-negative')}
                                            aria-label="Bỏ phim"
                                        >
                                            <Trash2 className="w-4 h-4" strokeWidth={1.5} />
                                        </button>
                                    </div>
                                ))
                            )}
                        </div>

                        <div className="p-5 border-t border-admin-line space-y-4">
                            {selectedMovies.length > 0 && (
                                <div className="space-y-3">
                                    <p className="text-xs text-admin-muted leading-5">
                                        Thông tin chi tiết của phim được tự động bổ sung sau khi lưu.
                                    </p>
                                    <div>
                                        <label className={adminField.label}>Quốc gia (tùy chọn)</label>
                                        <select
                                            value={batchCategory}
                                            onChange={(e) => setBatchCategory(e.target.value)}
                                            className={adminField.select}
                                        >
                                            <option value="">Không phân loại</option>
                                            <option value="KOREA">Hàn Quốc</option>
                                            <option value="CHINA">Trung Quốc</option>
                                            <option value="USUK">Âu Mỹ</option>
                                        </select>
                                    </div>
                                </div>
                            )}
                            <button
                                disabled={selectedMovies.length === 0 || isLoading}
                                onClick={handleBulkSubmit}
                                className={cn(adminButton.primary, 'w-full')}
                            >
                                {isLoading ? <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.5} /> : <Save className="w-4 h-4" strokeWidth={1.5} />}
                                <span>Lưu {selectedMovies.length} phim</span>
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
