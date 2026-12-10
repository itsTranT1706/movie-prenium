'use client';

import React, { useState, useEffect } from 'react';
import { AnimatePresence, Reorder } from 'framer-motion';
import { Plus, Search, Loader2, RefreshCw } from 'lucide-react';
import { apiClient } from '@/shared/lib/api';
import { BannerCard } from './banner-card';
import { BannerFormModal } from './banner-form-modal';
import { toast } from 'sonner';
import { cn } from '@/shared/lib/utils';
import { adminButton, adminField, AdminEmpty } from '@/features/admin/components/admin-ui';

export interface AdminTopBanner {
    id: string;
    externalId: string | null;
    slug: string | null;
    title: string;
    originalTitle: string | null;
    mediaType: 'MOVIE' | 'TV';
    description: string | null;
    posterUrl: string | null;
    backdropUrl: string | null;
    logoUrl: string | null;
    trailerUrl: string | null;
    releaseDate: string | null;
    duration: number | null;
    rating: number | null;
    genres: string[];
    order: number;
    isActive: boolean;
    episodeCurrent?: string | null;
    quality?: string | null;
    lang?: string | null;
}

export function BannerManagementClient() {
    const [banners, setBanners] = useState<AdminTopBanner[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isError, setIsError] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingBanner, setEditingBanner] = useState<AdminTopBanner | null>(null);

    const fetchBanners = async () => {
        try {
            setIsLoading(true);
            setIsError(false);
            const response = await apiClient.request<AdminTopBanner[]>('/top-banners');
            if (response.success && response.data) {
                // Sort by order
                const sorted = response.data.sort((a, b) => a.order - b.order);
                setBanners(sorted);
            } else {
                setIsError(true);
            }
        } catch (error) {
            console.error('Failed to fetch banners:', error);
            setIsError(true);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchBanners();
    }, []);

    const handleAdd = () => {
        setEditingBanner(null);
        setIsModalOpen(true);
    };

    const handleEdit = (banner: AdminTopBanner) => {
        setEditingBanner(banner);
        setIsModalOpen(true);
    };

    const handleDelete = async (id: string) => {
        if (!confirm('Bạn có chắc chắn muốn xóa banner này?')) return;

        try {
            const response = await apiClient.request(`/top-banners/${id}`, { method: 'DELETE' });
            if (response.success) {
                toast.success('Xóa banner thành công');
                setBanners(prev => prev.filter(b => b.id !== id));
            } else {
                toast.error('Xóa banner thất bại: ' + response.error);
            }
        } catch (error) {
            toast.error('Lỗi khi xóa banner');
        }
    };

    const handleToggleActive = async (banner: AdminTopBanner) => {
        try {
            const response = await apiClient.request(`/top-banners/${banner.id}`, {
                method: 'PUT',
                body: JSON.stringify({ isActive: !banner.isActive })
            });
            if (response.success) {
                setBanners(prev => prev.map(b => 
                    b.id === banner.id ? { ...b, isActive: !b.isActive } : b
                ));
                toast.success(`${banner.isActive ? 'Ẩn' : 'Hiện'} banner thành công`);
            }
        } catch (error) {
            toast.error('Lỗi khi cập nhật trạng thái');
        }
    };

    const handleRefreshBanner = async (banner: AdminTopBanner) => {
        const toastId = toast.loading(`Đang tải từ KKPhim: ${banner.title}...`);
        try {
            const response = await apiClient.request<AdminTopBanner>(`/top-banners/${banner.id}/refresh`, {
                method: 'POST',
            });
            if (response.success && response.data) {
                setBanners(prev => prev.map(b => b.id === banner.id ? response.data! : b));
                const updated = response.data;
                const changes = [
                    updated.episodeCurrent && `Tập: ${updated.episodeCurrent}`,
                    updated.quality && `Chất lượng: ${updated.quality}`,
                    updated.lang && `Ngôn ngữ: ${updated.lang}`,
                ].filter(Boolean).join(' · ');
                toast.success(changes || 'Đã cập nhật metadata banner', { id: toastId });
            } else {
                toast.error(`Không thể cập nhật: ${response.error}`, { id: toastId });
            }
        } catch (error) {
            toast.error('Lỗi khi kết nối tới nguồn', { id: toastId });
        }
    };

    const handleReorder = async (newOrder: AdminTopBanner[]) => {
        // Optimistically update local state
        setBanners(newOrder);

        try {
            const ids = newOrder.map(b => b.id);
            const response = await apiClient.request('/top-banners/reorder', {
                method: 'POST',
                body: JSON.stringify({ ids })
            });

            if (!response.success) {
                toast.error('Không thể lưu thứ tự mới: ' + response.error);
                fetchBanners(); // Reset to server state
            } else {
                // Update order values locally to reflect the new state purely for UI consistency if needed
                setBanners(newOrder.map((b, i) => ({ ...b, order: i })));
            }
        } catch (error) {
            console.error('Reorder error:', error);
            toast.error('Lỗi khi lưu thứ tự banner');
            fetchBanners();
        }
    };

    const filteredBanners = banners.filter(b => 
        b.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
        b.originalTitle?.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <div className="space-y-6">
            {/* Actions Bar */}
            <div className="flex flex-col sm:flex-row gap-3 sm:items-center justify-between">
                <label className="relative w-full sm:w-80">
                    <span className="sr-only">Tìm banner</span>
                    <Search
                        className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-admin-muted pointer-events-none"
                        strokeWidth={1.5}
                    />
                    <input
                        type="text"
                        placeholder="Tìm banner theo tên"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className={cn(adminField.input, 'pl-9')}
                    />
                </label>

                <div className="flex items-center gap-2">
                    <button
                        onClick={fetchBanners}
                        className={adminButton.icon}
                        disabled={isLoading}
                        aria-label="Tải lại"
                    >
                        <RefreshCw className={cn('w-4 h-4', isLoading && 'animate-spin')} strokeWidth={1.5} />
                    </button>
                    <button onClick={handleAdd} className={cn(adminButton.primary, 'flex-1 sm:flex-none')}>
                        <Plus className="w-4 h-4" strokeWidth={1.5} />
                        <span>Thêm banner</span>
                    </button>
                </div>
            </div>

            {/* List Section */}
            {isLoading && banners.length === 0 ? (
                <div className="py-24 flex items-center justify-center gap-2 text-sm text-admin-muted">
                    <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.5} />
                    <span>Đang tải danh sách banner</span>
                </div>
            ) : isError ? (
                <AdminEmpty
                    title="Không tải được danh sách banner"
                    description="Máy chủ không phản hồi. Thử tải lại sau ít phút."
                    action={
                        <button onClick={fetchBanners} className={adminButton.secondary}>
                            Thử lại
                        </button>
                    }
                />
            ) : filteredBanners.length === 0 ? (
                <AdminEmpty
                    title="Không có banner nào"
                    description="Thử từ khoá khác hoặc thêm banner mới."
                />
            ) : (
                <Reorder.Group
                    axis="y"
                    values={filteredBanners}
                    onReorder={handleReorder}
                    className="grid grid-cols-1 gap-3"
                >
                    <AnimatePresence mode='popLayout'>
                        {filteredBanners.map((banner, index) => (
                            <BannerCard
                                key={banner.id}
                                banner={banner}
                                index={index}
                                onEdit={() => handleEdit(banner)}
                                onDelete={() => handleDelete(banner.id)}
                                onToggleActive={() => handleToggleActive(banner)}
                                onRefresh={() => handleRefreshBanner(banner)}
                            />
                        ))}
                    </AnimatePresence>
                </Reorder.Group>
            )}

            {/* Form Modal */}
            <BannerFormModal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                banner={editingBanner}
                onSuccess={() => {
                    setIsModalOpen(false);
                    fetchBanners();
                }}
            />
        </div>
    );
}
