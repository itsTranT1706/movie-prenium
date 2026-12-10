'use client';

import React, { useState, useEffect } from 'react';
import { AnimatePresence, Reorder } from 'framer-motion';
import { Plus, Search, Loader2, RefreshCw, Trash2 } from 'lucide-react';
import { apiClient } from '@/shared/lib/api';
import { CuratedMovieCard, AdminCuratedMovie } from './curated-movie-card';
import { CuratedMovieFormModal } from './curated-movie-form-modal';
import { CuratedMovieBatchAddModal } from './curated-movie-batch-add-modal';
import { toast } from 'sonner';
import { cn } from '@/shared/lib/utils';
import { LayoutGrid } from 'lucide-react';
import {
    AdminPageHeader,
    AdminEmpty,
    adminButton,
    adminField,
    adminSurface,
} from '@/features/admin/components/admin-ui';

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
            <AdminPageHeader
                title={title}
                description="Thêm phim và kéo thả để sắp xếp thứ tự trong mục này."
                actions={
                    <>
                        <button
                            onClick={fetchMovies}
                            className={adminButton.icon}
                            disabled={isLoading}
                            aria-label="Tải lại"
                        >
                            <RefreshCw className={cn("w-4 h-4", isLoading && "animate-spin")} strokeWidth={1.5} />
                        </button>
                        <button onClick={() => setIsBatchModalOpen(true)} className={adminButton.secondary}>
                            <LayoutGrid className="w-4 h-4 text-admin-muted" strokeWidth={1.5} />
                            <span>Thêm nhiều</span>
                        </button>
                        <button onClick={handleAdd} className={adminButton.primary}>
                            <Plus className="w-4 h-4" strokeWidth={1.5} />
                            <span>Thêm phim</span>
                        </button>
                    </>
                }
            />

            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                {/* Category Tabs */}
                <div className="flex flex-wrap items-center gap-1 p-1 bg-admin-card border border-admin-line rounded-lg w-fit">
                    {[
                        { id: 'ALL', label: 'Tất cả' },
                        { id: 'KOREA', label: 'Hàn Quốc' },
                        { id: 'CHINA', label: 'Trung Quốc' },
                        { id: 'USUK', label: 'Âu Mỹ' }
                    ].map((cat) => (
                        <button
                            key={cat.id}
                            onClick={() => setSelectedCategory(cat.id)}
                            className={cn(
                                "h-8 px-3 text-sm rounded-md transition-colors duration-150 ease-admin flex items-center gap-2",
                                selectedCategory === cat.id
                                    ? "bg-admin-raised text-admin-text shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]"
                                    : "text-admin-muted hover:text-admin-text"
                            )}
                        >
                            {cat.label}
                            <span className="font-admin-mono text-xs text-admin-muted tabular-nums">
                                {categoryCounts[cat.id as keyof typeof categoryCounts]}
                            </span>
                        </button>
                    ))}
                </div>

                <div className="relative w-full lg:w-72">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-admin-muted pointer-events-none" strokeWidth={1.5} />
                    <input
                        type="text"
                        placeholder="Tìm trong mục"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className={cn(adminField.input, 'pl-9')}
                    />
                </div>
            </div>

            {/* Bulk Selection Bar */}
            <div className={cn(adminSurface.panel, 'rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between px-4 py-3 gap-3 min-h-[52px]')}>
                <div className="flex items-center gap-3">
                    <input
                        type="checkbox"
                        checked={filteredMovies.length > 0 && filteredMovies.every(m => selectedIds.includes(m.id))}
                        onChange={(e) => handleSelectAll(e.target.checked)}
                        disabled={filteredMovies.length === 0}
                        className={cn(adminField.checkbox, 'cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed')}
                        id="select-all-header"
                    />
                    <label htmlFor="select-all-header" className="text-sm text-admin-secondary cursor-pointer select-none">
                        Chọn tất cả <span className="font-admin-mono tabular-nums text-admin-muted">({filteredMovies.length})</span>
                    </label>
                </div>

                {selectedIds.length > 0 && (
                    <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-end">
                        <span className="text-sm text-admin-secondary">
                            Đã chọn <span className="font-admin-mono tabular-nums text-admin-text">{selectedIds.length}</span> phim
                        </span>
                        <div className="flex items-center gap-2">
                            <button onClick={() => setSelectedIds([])} className={cn(adminButton.ghost, adminButton.sm)}>
                                Bỏ chọn
                            </button>
                            <button onClick={handleBulkDelete} className={cn(adminButton.danger, adminButton.sm)}>
                                <Trash2 className="w-4 h-4" strokeWidth={1.5} />
                                <span>Xóa {selectedIds.length} phim</span>
                            </button>
                        </div>
                    </div>
                )}
            </div>

            {isLoading && movies.length === 0 ? (
                <div className="py-24 flex items-center justify-center gap-2 text-sm text-admin-muted">
                    <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.5} />
                    <span>Đang tải phim</span>
                </div>
            ) : isError ? (
                <AdminEmpty
                    title="Không tải được danh sách phim"
                    description="Kiểm tra kết nối tới server rồi thử lại."
                    action={<button onClick={fetchMovies} className={adminButton.secondary}>Thử lại</button>}
                />
            ) : filteredMovies.length === 0 ? (
                <AdminEmpty
                    title={movies.length === 0 ? 'Mục này chưa có phim' : 'Không có phim khớp bộ lọc'}
                />
            ) : (
                <Reorder.Group axis="y" values={filteredMovies} onReorder={handleReorder} className="grid grid-cols-1 gap-2">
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
