'use client';

import React, { useState } from 'react';
import { Reorder, useDragControls } from 'framer-motion';
import {
    Edit2,
    Trash2,
    GripVertical,
    Film,
    Tv,
    Hash,
    RefreshCw,
    MoreHorizontal,
} from 'lucide-react';
import { cn } from '@/shared/lib/utils';
import { AdminTopBanner } from './banner-management-client';
import { Badge } from '@/features/admin/ui/badge';
import { Button } from '@/features/admin/ui/button';
import { Switch } from '@/features/admin/ui/switch';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/features/admin/ui/tooltip';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuGroup,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/features/admin/ui/dropdown-menu';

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
                'flex flex-col gap-4 rounded-xl bg-ad-card p-3 text-ad-card-foreground shadow-xs ring-1 ring-ad-foreground/10 transition-shadow hover:ring-ad-foreground/20 md:flex-row md:items-center',
                !banner.isActive && 'opacity-60'
            )}
        >
            {/* Drag Handle & Index */}
            <div className="hidden w-8 flex-col items-center gap-1 text-ad-muted-foreground md:flex">
                <div
                    onPointerDown={(e) => controls.start(e)}
                    className="cursor-grab rounded-md p-1.5 transition-colors hover:bg-ad-muted hover:text-ad-foreground active:cursor-grabbing"
                    aria-label="Kéo để đổi thứ tự"
                >
                    <GripVertical className="size-4" />
                </div>
                <span className="font-admin-mono text-xs tabular-nums">{banner.order + 1}</span>
            </div>

            {/* Backdrop Preview */}
            <div className="relative aspect-video w-full flex-shrink-0 overflow-hidden rounded-lg bg-ad-muted ring-1 ring-ad-foreground/10 md:w-52">
                {banner.backdropUrl ? (
                    <img
                        src={banner.backdropUrl}
                        alt={banner.title}
                        className="h-full w-full object-cover"
                    />
                ) : (
                    <div className="flex h-full w-full items-center justify-center">
                        <Film className="size-6 text-ad-muted-foreground" />
                    </div>
                )}
            </div>

            {/* Info Section */}
            <div className="min-w-0 flex-1 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                    <h3 className="max-w-[320px] truncate text-base font-medium text-ad-foreground">{banner.title}</h3>
                    <Badge variant="secondary" className="font-normal">
                        {banner.mediaType === 'MOVIE' ? <Film /> : <Tv />}
                        {banner.mediaType === 'MOVIE' ? 'Phim lẻ' : 'Phim bộ'}
                    </Badge>
                    {banner.rating && (
                        <Badge variant="outline" className="font-admin-mono font-normal tabular-nums">
                            IMDb {banner.rating.toFixed(1)}
                        </Badge>
                    )}
                    {!banner.isActive && (
                        <Badge variant="outline" className="font-normal text-ad-muted-foreground">
                            Đã ẩn
                        </Badge>
                    )}
                </div>

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ad-muted-foreground">
                    {banner.slug && (
                        <span className="inline-flex items-center gap-1 font-admin-mono">
                            <Hash className="size-3.5" />
                            {banner.slug}
                        </span>
                    )}
                    {banner.externalId && (
                        <span className="font-admin-mono tabular-nums">TMDB {banner.externalId}</span>
                    )}
                    {banner.genres?.length > 0 && (
                        <span>
                            {banner.genres.slice(0, 4).join(', ')}
                            {banner.genres.length > 4 && ` và ${banner.genres.length - 4} thể loại khác`}
                        </span>
                    )}
                </div>

                <p className="line-clamp-1 max-w-xl text-sm text-ad-muted-foreground">
                    {banner.description || 'Chưa có mô tả'}
                </p>
            </div>

            {/* Actions */}
            <div className="flex items-center gap-1 md:pr-1">
                <label className="mr-2 flex items-center gap-2 text-sm text-ad-muted-foreground">
                    <Switch
                        checked={banner.isActive}
                        onCheckedChange={() => onToggleActive()}
                        aria-label={banner.isActive ? 'Ẩn banner' : 'Hiện banner'}
                    />
                    <span className="max-sm:sr-only">Hiển thị</span>
                </label>

                <Tooltip>
                    <TooltipTrigger
                        render={
                            <Button
                                variant="ghost"
                                size="icon"
                                onClick={handleRefresh}
                                disabled={isRefreshing || !banner.slug}
                                aria-label="Đồng bộ từ KKPhim"
                            />
                        }
                    >
                        <RefreshCw className={cn(isRefreshing && 'animate-spin')} />
                    </TooltipTrigger>
                    <TooltipContent>{banner.slug ? 'Đồng bộ từ KKPhim' : 'Không có slug để đồng bộ'}</TooltipContent>
                </Tooltip>

                <Button variant="ghost" size="icon" onClick={onEdit} aria-label="Chỉnh sửa">
                    <Edit2 />
                </Button>

                <DropdownMenu>
                    <DropdownMenuTrigger render={<Button variant="ghost" size="icon" aria-label="Thao tác khác" />}>
                        <MoreHorizontal />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-48">
                        <DropdownMenuGroup>
                            <DropdownMenuItem onClick={onEdit}>
                                <Edit2 />
                                Chỉnh sửa
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={handleRefresh} disabled={isRefreshing || !banner.slug}>
                                <RefreshCw />
                                Đồng bộ từ KKPhim
                            </DropdownMenuItem>
                        </DropdownMenuGroup>
                        <DropdownMenuSeparator />
                        <DropdownMenuGroup>
                            <DropdownMenuItem variant="destructive" onClick={onDelete}>
                                <Trash2 />
                                Xóa banner
                            </DropdownMenuItem>
                        </DropdownMenuGroup>
                    </DropdownMenuContent>
                </DropdownMenu>
            </div>
        </Reorder.Item>
    );
}
