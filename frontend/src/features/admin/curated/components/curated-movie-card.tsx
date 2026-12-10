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
    RefreshCw,
} from 'lucide-react';
import { cn } from '@/shared/lib/utils';
import { adminButton, adminField, StatusLabel } from '@/features/admin/components/admin-ui';

export interface AdminCuratedMovie {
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
    ageRating?: string | null;
    episodeCurrent?: string | null;
    isActive: boolean;
    listKey: string;
    category?: string | null;
    quality?: string | null;
    lang?: string | null;
    movie?: any;
}

// ...

interface CuratedMovieCardProps {
    movie: AdminCuratedMovie;
    index: number;
    onEdit: () => void;
    onDelete: () => void;
    onToggleActive: () => void;
    onRefresh: () => Promise<void>;
    isSelected?: boolean;
    onSelectChange?: (selected: boolean) => void;
}

const CATEGORY_MAP: Record<string, { label: string }> = {
    'KOREA': { label: 'Hàn Quốc' },
    'CHINA': { label: 'Trung Quốc' },
    'USUK': { label: 'Âu Mỹ' },
};

const metaChip = 'inline-flex items-center h-5 px-1.5 rounded-md bg-admin-raised border border-admin-line text-xs text-admin-secondary';

export function CuratedMovieCard({ 
    movie, 
    index, 
    onEdit, 
    onDelete, 
    onToggleActive, 
    onRefresh,
    isSelected = false,
    onSelectChange,
}: CuratedMovieCardProps) {
    const controls = useDragControls();
    const categoryInfo = movie.category ? CATEGORY_MAP[movie.category] : null;
    const [isRefreshing, setIsRefreshing] = useState(false);
    
    // Resolve movie metadata from relation if present, otherwise fallback to root object
    const displayMovie = movie.movie || movie;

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
            value={movie}
            dragListener={false}
            dragControls={controls}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className={cn(
                "relative group flex flex-col md:flex-row items-center gap-4 p-3 bg-admin-card border rounded-xl transition-colors duration-150 ease-admin",
                isSelected ? "border-admin-secondary/40" : "border-admin-line hover:border-admin-secondary/20"
            )}
        >
            {/* Selection Checkbox */}
            <div className="absolute md:relative top-4 left-4 md:top-auto md:left-auto z-10 flex items-center justify-center flex-shrink-0 p-1.5 -m-1.5">
                <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={(e) => onSelectChange?.(e.target.checked)}
                    className={cn(adminField.checkbox, 'cursor-pointer')}
                    aria-label="Chọn phim"
                />
            </div>

            {/* Drag Handle & Index */}
            <div className="hidden md:flex flex-col items-center gap-1 w-6 text-admin-muted">
                <div
                    onPointerDown={(e) => controls.start(e)}
                    className="cursor-grab active:cursor-grabbing p-1 hover:text-admin-text transition-colors duration-150 ease-admin"
                    aria-label="Kéo để sắp xếp"
                >
                    <GripVertical className="w-4 h-4" strokeWidth={1.5} />
                </div>
                <span className="font-admin-mono text-xs tabular-nums">{index + 1}</span>
            </div>

            {/* Poster Preview */}
            <div className={cn(
                "relative w-24 md:w-16 aspect-[2/3] rounded-lg overflow-hidden bg-admin-raised border border-admin-line flex-shrink-0",
                !movie.isActive && "opacity-50"
            )}>
                {displayMovie.posterUrl ? (
                    <img
                        src={displayMovie.posterUrl}
                        alt={displayMovie.title}
                        className="w-full h-full object-cover"
                    />
                ) : (
                    <div className="w-full h-full flex items-center justify-center">
                        <Film className="w-4 h-4 text-admin-muted" strokeWidth={1.5} />
                    </div>
                )}
            </div>

            {/* Info Section */}
            <div className="flex-1 min-w-0 space-y-2">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <h3 className={cn("text-sm font-medium truncate max-w-[320px]", movie.isActive ? "text-admin-text" : "text-admin-secondary")}>
                        {displayMovie.title}
                    </h3>
                    {!movie.isActive && <StatusLabel tone="neutral">Đã ẩn</StatusLabel>}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                    <span className={metaChip}>{displayMovie.mediaType === 'TV' ? 'Phim bộ' : 'Phim lẻ'}</span>
                    {categoryInfo && <span className={metaChip}>{categoryInfo.label}</span>}
                    {displayMovie.ageRating && <span className={metaChip}>{displayMovie.ageRating}</span>}
                    {displayMovie.episodeCurrent && <span className={metaChip}>{displayMovie.episodeCurrent}</span>}
                    {displayMovie.rating && (
                        <span className={cn(metaChip, 'font-admin-mono tabular-nums')}>{displayMovie.rating.toFixed(1)}</span>
                    )}
                    {displayMovie.trailerUrl && <span className={metaChip}>Có trailer</span>}
                </div>

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-admin-mono text-xs text-admin-muted">
                    {displayMovie.slug && <span className="truncate max-w-[280px]">{displayMovie.slug}</span>}
                    {displayMovie.externalId && <span>TMDB {displayMovie.externalId}</span>}
                    {displayMovie.genres && displayMovie.genres.length > 0 && (
                        <span className="font-sans">
                            {displayMovie.genres.slice(0, 5).join(', ')}
                            {displayMovie.genres.length > 5 && ` +${displayMovie.genres.length - 5}`}
                        </span>
                    )}
                </div>

                <p className="text-xs text-admin-muted line-clamp-1 max-w-xl">
                    {displayMovie.description || "Chưa có mô tả"}
                </p>
            </div>

            {/* Actions */}
            <div className="flex items-center gap-1 mt-2 md:mt-0 shrink-0">
                <button
                    onClick={handleRefresh}
                    disabled={isRefreshing || !displayMovie.slug}
                    title={displayMovie.slug ? 'Đồng bộ từ KKPhim' : 'Không có slug để đồng bộ'}
                    aria-label="Đồng bộ từ KKPhim"
                    className={adminButton.icon}
                >
                    <RefreshCw className={cn("w-4 h-4", isRefreshing && "animate-spin")} strokeWidth={1.5} />
                </button>
                <button
                    onClick={onToggleActive}
                    title={movie.isActive ? "Ẩn phim" : "Hiện phim"}
                    aria-label={movie.isActive ? "Ẩn phim" : "Hiện phim"}
                    className={adminButton.icon}
                >
                    {movie.isActive ? <Eye className="w-4 h-4" strokeWidth={1.5} /> : <EyeOff className="w-4 h-4" strokeWidth={1.5} />}
                </button>
                <button onClick={onEdit} title="Chỉnh sửa" aria-label="Chỉnh sửa" className={adminButton.icon}>
                    <Edit2 className="w-4 h-4" strokeWidth={1.5} />
                </button>
                <button
                    onClick={onDelete}
                    title="Xóa khỏi danh sách"
                    aria-label="Xóa khỏi danh sách"
                    className={cn(adminButton.icon, 'hover:text-admin-negative')}
                >
                    <Trash2 className="w-4 h-4" strokeWidth={1.5} />
                </button>
            </div>
        </Reorder.Item>
    );
}
