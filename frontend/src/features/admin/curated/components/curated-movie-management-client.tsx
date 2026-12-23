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
import { AdminPageHeader, AdminEmpty } from '@/features/admin/components/admin-ui';
import { Button } from '@/features/admin/ui/button';
import { Card } from '@/features/admin/ui/card';
import { Checkbox } from '@/features/admin/ui/checkbox';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/features/admin/ui/input-group';
import { Label } from '@/features/admin/ui/label';
import { Tabs, TabsList, TabsTrigger } from '@/features/admin/ui/tabs';

const CATEGORY_TABS = [
    { id: 'ALL', label: 'Tất cả' },
    { id: 'KOREA', label: 'Hàn Quốc' },
    { id: 'CHINA', label: 'Trung Quốc' },
    { id: 'USUK', label: 'Âu Mỹ' },
];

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

    const allVisibleSelected = filteredMovies.length > 0 && filteredMovies.every(m => selectedIds.includes(m.id));

    return (
        <div className="space-y-6">
            <AdminPageHeader
                title={title}
                description="Thêm phim và kéo thả để sắp xếp thứ tự trong mục này."
                actions={
                    <>
                        <Button variant="outline" size="icon" onClick={fetchMovies} disabled={isLoading} aria-label="Tải lại">
                            <RefreshCw className={cn(isLoading && "animate-spin")} />
                        </Button>
                        <Button variant="outline" onClick={() => setIsBatchModalOpen(true)}>
                            <LayoutGrid />
                            Thêm nhiều
                        </Button>
                        <Button onClick={handleAdd}>
                            <Plus />
                            Thêm phim
                        </Button>
                    </>
                }
            />

            <Card className="gap-0 py-0">
                {/* Toolbar: category tabs + search */}
                <div className="flex flex-col gap-3 border-b px-6 py-4 lg:flex-row lg:items-center lg:justify-between">
                    <Tabs value={selectedCategory} onValueChange={(value) => setSelectedCategory(value as string)}>
                        <TabsList>
                            {CATEGORY_TABS.map((cat) => (
                                <TabsTrigger key={cat.id} value={cat.id}>
                                    {cat.label}
                                    <span className="font-admin-mono text-xs tabular-nums text-ad-muted-foreground">
                                        {categoryCounts[cat.id as keyof typeof categoryCounts]}
                                    </span>
                                </TabsTrigger>
                            ))}
                        </TabsList>
                    </Tabs>

                    <InputGroup className="w-full lg:w-72">
                        <InputGroupAddon>
                            <Search />
                        </InputGroupAddon>
                        <InputGroupInput
                            placeholder="Tìm trong mục"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </InputGroup>
                </div>

                {/* Bulk selection bar */}
                <div className="flex min-h-14 flex-col items-start justify-between gap-3 border-b px-6 py-3 sm:flex-row sm:items-center">
                    <div className="flex items-center gap-3">
                        <Checkbox
                            id="select-all-header"
                            checked={allVisibleSelected}
                            onCheckedChange={(checked) => handleSelectAll(checked)}
                            disabled={filteredMovies.length === 0}
                        />
                        <Label htmlFor="select-all-header" className="font-normal text-ad-muted-foreground">
                            Chọn tất cả <span className="font-admin-mono tabular-nums">({filteredMovies.length})</span>
                        </Label>
                    </div>

                    {selectedIds.length > 0 && (
                        <div className="flex w-full items-center justify-between gap-3 sm:w-auto sm:justify-end">
                            <span className="text-sm text-ad-muted-foreground">
                                Đã chọn <span className="font-admin-mono tabular-nums text-ad-foreground">{selectedIds.length}</span> phim
                            </span>
                            <div className="flex items-center gap-2">
                                <Button variant="ghost" size="sm" onClick={() => setSelectedIds([])}>
                                    Bỏ chọn
                                </Button>
                                <Button variant="destructive" size="sm" onClick={handleBulkDelete}>
                                    <Trash2 />
                                    Xóa {selectedIds.length} phim
                                </Button>
                            </div>
                        </div>
                    )}
                </div>

                <div className="p-4 sm:p-6">
                    {isLoading && movies.length === 0 ? (
                        <div className="flex items-center justify-center gap-2 py-24 text-sm text-ad-muted-foreground">
                            <Loader2 className="size-4 animate-spin" />
                            <span>Đang tải phim</span>
                        </div>
                    ) : isError ? (
                        <AdminEmpty
                            title="Không tải được danh sách phim"
                            description="Kiểm tra kết nối tới server rồi thử lại."
                            action={<Button variant="outline" onClick={fetchMovies}>Thử lại</Button>}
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
                </div>
            </Card>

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
