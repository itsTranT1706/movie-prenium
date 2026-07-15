'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence, Reorder } from 'framer-motion';
import { Plus, Search, Loader2, RefreshCw, AlertCircle, Film, Trash2 } from 'lucide-react';
import { apiClient } from '@/shared/lib/api';
import { CuratedMovieCard, AdminCuratedMovie } from './curated-movie-card';
import { CuratedMovieFormModal } from './curated-movie-form-modal';
import { CuratedMovieBatchAddModal } from './curated-movie-batch-add-modal';
import { toast } from 'sonner';
import { cn } from '@/shared/lib/utils';
import { LayoutGrid } from 'lucide-react';

interface CuratedMovieManagementClientProps {
    listKey: string;
    title: string;
}

export function CuratedMovieManagementClient({ listKey, title }: CuratedMovieManagementClientProps) {
    const [movies, setMovies] = useState<AdminCuratedMovie[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isError, setIsError] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isBatchModalOpen, setIsBatchModalOpen] = useState(false);
    const [editingMovie, setEditingMovie] = useState<AdminCuratedMovie | null>(null);
    const [selectedIds, setSelectedIds] = useState<string[]>([]);

    const fetchMovies = async () => {
        try {
            setIsLoading(true);
            setIsError(false);
            const response = await apiClient.request<AdminCuratedMovie[]>(`/curated-movies/admin?listKey=${listKey}`);
            if (response.success && response.data) {
                setMovies(response.data);
            } else {
                setIsError(true);
            }
        } catch (error) {
            console.error('Failed to fetch movies:', error);
            setIsError(true);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchMovies();
        setSelectedIds([]);
    }, [listKey]);

    const handleAdd = () => {
        setEditingMovie(null);
        setIsModalOpen(true);
    };

    const handleEdit = (movie: AdminCuratedMovie) => {
        setEditingMovie(movie);
        setIsModalOpen(true);
    };

    const handleDelete = async (id: string) => {
        if (!confirm('Bạn có chắc chắn muốn xóa phim này khỏi danh sách?')) return;

        try {
            const response = await apiClient.request(`/curated-movies/${id}`, { method: 'DELETE' });
            if (response.success) {
                toast.success('Xóa thành công');
                setMovies(prev => prev.filter(m => m.id !== id));
                setSelectedIds(prev => prev.filter(x => x !== id));
            } else {
                toast.error('Xóa thất bại: ' + response.error);
            }
        } catch (error) {
            toast.error('Lỗi khi xóa');
        }
    };

    const handleSelectChange = (id: string, checked: boolean) => {
        if (checked) {
            setSelectedIds(prev => [...prev, id]);
        } else {
            setSelectedIds(prev => prev.filter(x => x !== id));
        }
    };

    const handleSelectAll = (checked: boolean) => {
        if (checked) {
            const visibleIds = filteredMovies.map(m => m.id);
            setSelectedIds(prev => {
                const newSelection = [...prev];
                visibleIds.forEach(id => {
                    if (!newSelection.includes(id)) {
                        newSelection.push(id);
                    }
                });
                return newSelection;
            });
        } else {
            const visibleIds = filteredMovies.map(m => m.id);
            setSelectedIds(prev => prev.filter(id => !visibleIds.includes(id)));
        }
    };

    const handleBulkDelete = async () => {
        if (selectedIds.length === 0) return;
        if (!confirm(`Bạn có chắc chắn muốn xóa ${selectedIds.length} phim đã chọn khỏi danh sách này?`)) return;

        const toastId = toast.loading(`Đang xóa ${selectedIds.length} phim...`);
        try {
            const response = await apiClient.request('/curated-movies/bulk-delete', {
                method: 'POST',
                body: JSON.stringify({ ids: selectedIds })
            });

            if (response.success) {
                toast.success('Xóa hàng loạt thành công', { id: toastId });
                setMovies(prev => prev.filter(m => !selectedIds.includes(m.id)));
                setSelectedIds([]);
            } else {
                toast.error('Xóa hàng loạt thất bại: ' + response.error, { id: toastId });
            }
        } catch (error) {
            toast.error('Lỗi khi xóa hàng loạt', { id: toastId });
        }
    };

    const handleToggleActive = async (movie: AdminCuratedMovie) => {
        try {
            const response = await apiClient.request(`/curated-movies/${movie.id}`, {
                method: 'PATCH',
                body: JSON.stringify({ isActive: !movie.isActive })
            });
            if (response.success) {
                setMovies(prev => prev.map(m => 
                    m.id === movie.id ? { ...m, isActive: !m.isActive } : m
                ));
                toast.success(`${movie.isActive ? 'Ẩn' : 'Hiện'} thành công`);
            }
        } catch (error) {
            toast.error('Lỗi khi cập nhật trạng thái');
        }
    };

    const handleRefreshMovie = async (movie: AdminCuratedMovie) => {
        const title = movie.movie?.title || movie.title;
        const toastId = toast.loading(`Đang tải từ KKPhim: ${title}...`);
        try {
            const response = await apiClient.request<AdminCuratedMovie>(`/curated-movies/${movie.id}/refresh`, {
                method: 'POST',
            });
            if (response.success && response.data) {
                setMovies(prev => prev.map(m => m.id === movie.id ? response.data! : m));
                const updated = response.data;
                const changes = [
                    updated.episodeCurrent && `Tập: ${updated.episodeCurrent}`,
                    updated.quality && `Chất lượng: ${updated.quality}`,
                    updated.lang && `Ngôn ngữ: ${updated.lang}`,
                ].filter(Boolean).join(' · ');
                toast.success(changes || 'Đã cập nhật metadata', { id: toastId });
            } else {
                toast.error(`Không thể cập nhật: ${response.error}`, { id: toastId });
            }
        } catch (error) {
            toast.error('Lỗi khi kết nối tới nguồn', { id: toastId });
        }
    };

    const handleReorder = async (newOrder: AdminCuratedMovie[]) => {
        setMovies(newOrder);

        try {
            const updates = newOrder.map((m, index) => ({ id: m.id, order: index }));
            const response = await apiClient.request('/curated-movies/reorder', {
                method: 'PUT',
                body: JSON.stringify({ listKey, updates })
            });

            if (!response.success) {
                toast.error('Không thể lưu thứ tự: ' + response.error);
                fetchMovies();
            }
        } catch (error) {
            console.error('Reorder error:', error);
            toast.error('Lỗi khi lưu thứ tự');
            fetchMovies();
        }
    };

    const filteredMovies = movies.filter(m => {
        const title = m.movie?.title || m.title || '';
        const matchesSearch = title.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesCategory = selectedCategory === 'ALL' || m.category === selectedCategory;
        return matchesSearch && matchesCategory;
    });

    const categoryCounts = {
        ALL: movies.length,
        KOREA: movies.filter(m => m.category === 'KOREA').length,
        CHINA: movies.filter(m => m.category === 'CHINA').length,
        USUK: movies.filter(m => m.category === 'USUK').length,
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row gap-4 items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-white">{title}</h1>
                    <p className="text-zinc-500 text-sm">Quản lý và sắp xếp thứ tự phim trong danh sách này.</p>
                </div>
                <div className="flex items-center gap-3 w-full sm:w-auto">
                    <div className="relative flex-1 sm:w-64">
                         <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                         <input 
                            type="text" 
                            placeholder="Tìm trong danh sách..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full bg-[#121214] border border-white/5 rounded-xl py-2 pl-9 pr-4 text-sm focus:outline-none focus:ring-1 focus:ring-[#e50914]/50"
                        />
                    </div>
                    <button 
                        onClick={fetchMovies}
                        className="p-2 bg-[#121214] border border-white/5 rounded-xl text-zinc-400 hover:text-white transition-all disabled:opacity-50"
                        disabled={isLoading}
                    >
                        <RefreshCw className={cn("w-5 h-5", isLoading && "animate-spin")} />
                    </button>
                    <button 
                        onClick={() => setIsBatchModalOpen(true)}
                        className="flex items-center gap-2 px-4 py-2 bg-white/5 border border-white/10 text-white font-bold text-sm rounded-xl hover:bg-white/10 transition-all active:scale-[0.98]"
                    >
                        <LayoutGrid className="w-5 h-5 text-indigo-500" />
                        <span>Thêm Nhiều</span>
                    </button>
                    <button 
                        onClick={handleAdd}
                        className="flex items-center gap-2 px-6 py-2 bg-[#e50914] text-white font-bold text-sm rounded-xl transition-all shadow-lg active:scale-[0.98]"
                    >
                        <Plus className="w-5 h-5" />
                        <span>Thêm Phim</span>
                    </button>
                </div>
            </div>

            {/* Category Tabs */}
            <div className="flex flex-wrap items-center gap-2 p-1.5 bg-[#121214]/50 border border-white/5 rounded-2xl w-fit">
                {[
                    { id: 'ALL', label: 'Tất cả', color: 'text-zinc-400' },
                    { id: 'KOREA', label: 'Hàn Quốc', color: 'text-blue-400' },
                    { id: 'CHINA', label: 'Trung Quốc', color: 'text-emerald-400' },
                    { id: 'USUK', label: 'Âu Mỹ', color: 'text-amber-400' }
                ].map((cat) => (
                    <button
                        key={cat.id}
                        onClick={() => setSelectedCategory(cat.id)}
                        className={cn(
                            "px-5 py-2 text-xs font-black uppercase tracking-widest rounded-xl transition-all flex items-center gap-2",
                            selectedCategory === cat.id 
                                ? "bg-white/10 text-white shadow-lg" 
                                : "text-zinc-500 hover:text-zinc-300 hover:bg-white/5"
                        )}
                    >
                        <span className={cn("w-1.5 h-1.5 rounded-full", 
                            cat.id === 'ALL' ? 'bg-zinc-500' : 
                            cat.id === 'KOREA' ? 'bg-blue-500' : 
                            cat.id === 'CHINA' ? 'bg-emerald-500' : 'bg-amber-500'
                        )} />
                        {cat.label}
                        <span className="ml-1 px-1.5 py-0.5 bg-white/5 rounded-md text-[9px] opacity-60">
                            {categoryCounts[cat.id as keyof typeof categoryCounts]}
                        </span>
                    </button>
                ))}
            </div>

            {/* Bulk Selection Bar */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-4 bg-[#121214]/50 border border-white/5 rounded-2xl gap-4">
                <div className="flex items-center gap-3">
                    <input 
                        type="checkbox"
                        checked={filteredMovies.length > 0 && filteredMovies.every(m => selectedIds.includes(m.id))}
                        onChange={(e) => handleSelectAll(e.target.checked)}
                        disabled={filteredMovies.length === 0}
                        className="w-5 h-5 rounded border-white/10 bg-white/5 text-[#e50914] focus:ring-0 focus:ring-offset-0 cursor-pointer accent-[#e50914] disabled:opacity-40 disabled:cursor-not-allowed"
                        id="select-all-header"
                    />
                    <label htmlFor="select-all-header" className="text-sm text-zinc-400 font-medium cursor-pointer select-none disabled:opacity-40">
                        Chọn tất cả ({filteredMovies.length} phim)
                    </label>
                </div>

                {selectedIds.length > 0 && (
                    <div className="flex items-center gap-4 animate-in fade-in slide-in-from-right-2 duration-200 w-full sm:w-auto justify-between sm:justify-end">
                        <span className="text-sm text-zinc-300">
                            Đã chọn <strong className="text-white font-bold">{selectedIds.length}</strong> phim
                        </span>
                        <div className="flex items-center gap-3">
                            <button
                                onClick={() => setSelectedIds([])}
                                className="px-3 py-1.5 text-xs text-zinc-400 hover:text-white font-bold uppercase transition-colors"
                            >
                                Hủy chọn
                            </button>
                            <button
                                onClick={handleBulkDelete}
                                className="flex items-center gap-2 px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-bold text-xs rounded-xl transition-all shadow-lg active:scale-[0.98]"
                            >
                                <Trash2 className="w-4 h-4" />
                                <span>Xóa đã chọn ({selectedIds.length})</span>
                            </button>
                        </div>
                    </div>
                )}
            </div>

            {isLoading && movies.length === 0 ? (
                <div className="py-24 flex flex-col items-center justify-center gap-4 text-zinc-500">
                    <Loader2 className="w-10 h-10 animate-spin text-[#e50914]" />
                    <p>Đang tải dữ liệu...</p>
                </div>
            ) : isError ? (
                <div className="py-24 flex flex-col items-center justify-center gap-4 text-zinc-500">
                    <AlertCircle className="w-12 h-12 text-red-500/50" />
                    <button onClick={fetchMovies} className="px-6 py-2 bg-white/5 text-white rounded-lg text-xs font-bold">Thử lại</button>
                </div>
            ) : filteredMovies.length === 0 ? (
                <div className="py-24 flex flex-col items-center justify-center gap-4 border-2 border-dashed border-white/5 rounded-3xl">
                    <Film className="w-12 h-12 text-zinc-800" />
                    <p className="text-zinc-500">Danh sách trống hoặc không tìm thấy phim.</p>
                </div>
            ) : (
                <Reorder.Group axis="y" values={filteredMovies} onReorder={handleReorder} className="grid grid-cols-1 gap-3">
                    <AnimatePresence mode='popLayout'>
                        {filteredMovies.map((movie, index) => (
                            <CuratedMovieCard 
                                key={movie.id} movie={movie} index={index}
                                isSelected={selectedIds.includes(movie.id)}
                                onSelectChange={(checked) => handleSelectChange(movie.id, checked)}
                                onEdit={() => handleEdit(movie)}
                                onDelete={() => handleDelete(movie.id)}
                                onToggleActive={() => handleToggleActive(movie)}
                                onRefresh={() => handleRefreshMovie(movie)}
                            />
                        ))}
                    </AnimatePresence>
                </Reorder.Group>
            )}

            <CuratedMovieFormModal 
                isOpen={isModalOpen} 
                onClose={() => setIsModalOpen(false)} 
                movie={editingMovie}
                listKey={listKey}
                onSuccess={() => {
                    setIsModalOpen(false);
                    fetchMovies();
                }}
            />

            <CuratedMovieBatchAddModal
                isOpen={isBatchModalOpen}
                onClose={() => setIsBatchModalOpen(false)}
                listKey={listKey}
                onSuccess={() => {
                    setIsBatchModalOpen(false);
                    fetchMovies();
                }}
            />
        </div>
    );
}
