'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence, Reorder } from 'framer-motion';
import { Plus, Search, Filter, Loader2, RefreshCw, AlertCircle, Images } from 'lucide-react';
import { apiClient } from '@/shared/lib/api';
import { BannerCard } from './banner-card';
import { BannerFormModal } from './banner-form-modal';
import { toast } from 'sonner';
import { cn } from '@/shared/lib/utils';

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
            <div className="flex flex-col sm:flex-row gap-4 items-center justify-between">
                <div className="relative w-full sm:w-80 group">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500 group-focus-within:text-[#e50914] transition-colors" />
                    <input 
                        type="text" 
                        placeholder="Tìm banner theo tên..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full bg-[#121214] border border-white/5 rounded-xl py-2.5 pl-10 pr-4 text-sm focus:outline-none focus:ring-1 focus:ring-[#e50914]/50 focus:bg-white/5 transition-all"
                    />
                </div>

                <div className="flex items-center gap-3 w-full sm:w-auto">
                    <button 
                        onClick={fetchBanners}
                        className="p-2.5 bg-[#121214] border border-white/5 rounded-xl text-zinc-400 hover:text-white transition-all disabled:opacity-50"
                        disabled={isLoading}
                    >
                        <RefreshCw className={cn("w-5 h-5", isLoading && "animate-spin")} />
                    </button>
                    <button 
                        onClick={handleAdd}
                        className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-6 py-2.5 bg-[#e50914] hover:bg-[#b90710] text-white font-bold text-sm rounded-xl transition-all shadow-lg shadow-[#e50914]/20 active:scale-[0.98]"
                    >
                        <Plus className="w-5 h-5" />
                        <span>Thêm Banner Mới</span>
                    </button>
                </div>
            </div>

            {/* List Section */}
            {isLoading && banners.length === 0 ? (
                <div className="py-24 flex flex-col items-center justify-center gap-4 text-zinc-500">
                    <Loader2 className="w-10 h-10 animate-spin text-[#e50914]" />
                    <p className="font-medium">Đang tải danh sách banner...</p>
                </div>
            ) : isError ? (
                <div className="py-24 flex flex-col items-center justify-center gap-4 text-zinc-500">
                    <AlertCircle className="w-12 h-12 text-red-500/50" />
                    <div className="text-center">
                        <p className="text-white font-bold mb-1">Không thể tải dữ liệu</p>
                        <p className="text-xs">Đã có lỗi xảy ra khi kết nối đến máy chủ.</p>
                    </div>
                    <button 
                        onClick={fetchBanners}
                        className="mt-2 px-6 py-2 bg-white/5 hover:bg-white/10 text-white rounded-lg text-xs font-bold transition-all"
                    >
                        Thử lại
                    </button>
                </div>
            ) : filteredBanners.length === 0 ? (
                <div className="py-24 flex flex-col items-center justify-center gap-4 border-2 border-dashed border-white/5 rounded-3xl">
                    <div className="w-16 h-16 bg-white/5 rounded-full flex items-center justify-center mb-2">
                        <Images className="w-8 h-8 text-zinc-600" />
                    </div>
                    <div className="text-center">
                        <p className="text-zinc-400 font-bold">Không tìm thấy banner nào</p>
                        <p className="text-zinc-600 text-xs mt-1">Hãy thử tìm kiếm khác hoặc thêm mới banner.</p>
                    </div>
                </div>
            ) : (
                <Reorder.Group 
                    axis="y"
                    values={filteredBanners}
                    onReorder={handleReorder}
                    className="grid grid-cols-1 gap-4"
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
