'use client';

import React, { useState } from 'react';
import { Reorder, useDragControls } from 'framer-motion';
import { 
    Edit2, 
    Trash2, 
    Eye, 
    EyeOff, 
    GripVertical, 
    Film, 
    Tv, 
    Hash,
    RefreshCw
} from 'lucide-react';
import { cn } from '@/shared/lib/utils';
import { AdminTopBanner } from './banner-management-client';
import { adminButton } from '@/features/admin/components/admin-ui';

interface BannerCardProps {
    banner: AdminTopBanner;
    index: number;
    onEdit: () => void;
    onDelete: () => void;
    onToggleActive: () => void;
    onRefresh: () => Promise<void>;
}

export function BannerCard({ banner, index, onEdit, onDelete, onToggleActive, onRefresh }: BannerCardProps) {
    const controls = useDragControls();
    const [isRefreshing, setIsRefreshing] = useState(false);

    const handleRefresh = async () => {
        setIsRefreshing(true);
        try {
            await onRefresh();
        } finally {
            setIsRefreshing(false);
        }
    };

    return (
        <Reorder.Item
            value={banner}
            dragListener={false}
            dragControls={controls}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className={cn(
                'flex flex-col md:flex-row md:items-center gap-4 p-3 bg-admin-card border border-admin-line rounded-2xl transition-colors duration-150 ease-admin hover:border-white/15',
                !banner.isActive && 'opacity-60'
            )}
        >
            {/* Drag Handle & Index */}
            <div className="hidden md:flex flex-col items-center gap-1 w-8 text-admin-muted">
                <div
                    onPointerDown={(e) => controls.start(e)}
                    className="cursor-grab active:cursor-grabbing p-1.5 rounded-md hover:text-admin-text hover:bg-admin-raised transition-colors duration-150 ease-admin"
                    aria-label="Kéo để đổi thứ tự"
                >
                    <GripVertical className="w-4 h-4" strokeWidth={1.5} />
                </div>
                <span className="font-admin-mono text-xs tabular-nums">{banner.order + 1}</span>
            </div>

            {/* Backdrop Preview */}
            <div className="relative w-full md:w-52 aspect-video rounded-xl overflow-hidden bg-admin-raised border border-admin-line flex-shrink-0">
                {banner.backdropUrl ? (
                    <img
                        src={banner.backdropUrl}
                        alt={banner.title}
                        className="w-full h-full object-cover"
                    />
                ) : (
                    <div className="w-full h-full flex items-center justify-center">
                        <Film className="w-6 h-6 text-admin-muted" strokeWidth={1.5} />
                    </div>
                )}
            </div>

            {/* Info Section */}
            <div className="flex-1 min-w-0 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-medium text-admin-text truncate max-w-[320px]">{banner.title}</h3>
                    {!banner.isActive && (
                        <span className="text-xs text-admin-muted">· Đã ẩn</span>
                    )}
                </div>

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-admin-muted">
                    <span className="inline-flex items-center gap-1.5">
                        {banner.mediaType === 'MOVIE'
                            ? <Film className="w-3.5 h-3.5" strokeWidth={1.5} />
                            : <Tv className="w-3.5 h-3.5" strokeWidth={1.5} />}
                        {banner.mediaType === 'MOVIE' ? 'Phim lẻ' : 'Phim bộ'}
                    </span>
                    {banner.rating && (
                        <span className="font-admin-mono tabular-nums">IMDb {banner.rating.toFixed(1)}</span>
                    )}
                    {banner.slug && (
                        <span className="inline-flex items-center gap-1 font-admin-mono">
                            <Hash className="w-3.5 h-3.5" strokeWidth={1.5} />
                            {banner.slug}
                        </span>
                    )}
                    {banner.externalId && (
                        <span className="font-admin-mono tabular-nums">TMDB {banner.externalId}</span>
                    )}
                </div>

                <p className="text-sm text-admin-secondary line-clamp-1 max-w-xl">
                    {banner.description || 'Chưa có mô tả'}
                </p>

                {banner.genres?.length > 0 && (
                    <p className="text-xs text-admin-muted">
                        {banner.genres.slice(0, 4).join(', ')}
                        {banner.genres.length > 4 && ` và ${banner.genres.length - 4} thể loại khác`}
                    </p>
                )}
            </div>

            {/* Actions */}
            <div className="flex items-center gap-1 md:pr-1">
                <button
                    onClick={handleRefresh}
                    disabled={isRefreshing || !banner.slug}
                    title={banner.slug ? 'Đồng bộ từ KKPhim' : 'Không có slug để đồng bộ'}
                    aria-label="Đồng bộ từ KKPhim"
                    className={adminButton.icon}
                >
                    <RefreshCw className={cn('w-4 h-4', isRefreshing && 'animate-spin')} strokeWidth={1.5} />
                </button>
                <button
                    onClick={onToggleActive}
                    title={banner.isActive ? 'Ẩn banner' : 'Hiện banner'}
                    aria-label={banner.isActive ? 'Ẩn banner' : 'Hiện banner'}
                    className={adminButton.icon}
                >
                    {banner.isActive
                        ? <Eye className="w-4 h-4" strokeWidth={1.5} />
                        : <EyeOff className="w-4 h-4" strokeWidth={1.5} />}
                </button>
                <button
                    onClick={onEdit}
                    title="Chỉnh sửa"
                    aria-label="Chỉnh sửa"
                    className={adminButton.icon}
                >
                    <Edit2 className="w-4 h-4" strokeWidth={1.5} />
                </button>
                <button
                    onClick={onDelete}
                    title="Xóa banner"
                    aria-label="Xóa banner"
                    className={cn(adminButton.icon, 'hover:text-admin-negative')}
                >
                    <Trash2 className="w-4 h-4" strokeWidth={1.5} />
                </button>
            </div>
        </Reorder.Item>
    );
}
