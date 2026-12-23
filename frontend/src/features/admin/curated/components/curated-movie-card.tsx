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
import { Badge } from '@/features/admin/ui/badge';
import { Button } from '@/features/admin/ui/button';
import { Checkbox } from '@/features/admin/ui/checkbox';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/features/admin/ui/tooltip';

/** Icon button with a tooltip label. */
function ActionButton({
    label,
    onClick,
    disabled,
    destructive,
    children,
}: {
    label: string;
    onClick: () => void;
    disabled?: boolean;
    destructive?: boolean;
    children: React.ReactNode;
}) {
    return (
        <Tooltip>
            <TooltipTrigger
                render={
                    <Button
                        variant="ghost"
                        size="icon-sm"
                        onClick={onClick}
                        disabled={disabled}
                        aria-label={label}
                        className={cn('text-ad-muted-foreground', destructive && 'hover:bg-ad-destructive/10 hover:text-ad-destructive')}
                    />
                }
            >
                {children}
            </TooltipTrigger>
            <TooltipContent>{label}</TooltipContent>
        </Tooltip>
    );
}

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
                "relative group flex flex-col md:flex-row items-center gap-4 p-3 bg-ad-card border rounded-xl transition-colors",
                isSelected ? "border-ad-primary/40 bg-ad-primary/5" : "hover:bg-ad-muted/40"
            )}
        >
            {/* Selection Checkbox */}
            <div className="absolute md:relative top-4 left-4 md:top-auto md:left-auto z-10 flex items-center justify-center flex-shrink-0 p-1.5 -m-1.5">
                <Checkbox
                    checked={isSelected}
                    onCheckedChange={(checked) => onSelectChange?.(checked)}
                    aria-label="Chọn phim"
                />
            </div>

            {/* Drag Handle & Index */}
            <div className="hidden md:flex flex-col items-center gap-1 w-6 text-ad-muted-foreground">
                <div
                    onPointerDown={(e) => controls.start(e)}
                    className="cursor-grab active:cursor-grabbing p-1 hover:text-ad-foreground transition-colors"
                    aria-label="Kéo để sắp xếp"
                >
                    <GripVertical className="size-4" />
                </div>
                <span className="font-admin-mono text-xs tabular-nums">{index + 1}</span>
            </div>

            {/* Poster Preview */}
            <div className={cn(
                "relative w-24 md:w-16 aspect-[2/3] rounded-lg overflow-hidden bg-ad-muted border flex-shrink-0",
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
                        <Film className="w-4 h-4 text-ad-muted-foreground" strokeWidth={1.5} />
                    </div>
                )}
            </div>

            {/* Info Section */}
            <div className="flex-1 min-w-0 space-y-2">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <h3 className={cn("text-sm font-medium truncate max-w-[320px]", movie.isActive ? "text-ad-foreground" : "text-ad-muted-foreground")}>
                        {displayMovie.title}
                    </h3>
                    {!movie.isActive && <Badge variant="secondary">Đã ẩn</Badge>}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                    <Badge variant="outline" className="font-normal text-ad-muted-foreground">{displayMovie.mediaType === 'TV' ? 'Phim bộ' : 'Phim lẻ'}</Badge>
                    {categoryInfo && <Badge variant="outline" className="font-normal text-ad-muted-foreground">{categoryInfo.label}</Badge>}
                    {displayMovie.ageRating && <Badge variant="outline" className="font-normal text-ad-muted-foreground">{displayMovie.ageRating}</Badge>}
                    {displayMovie.episodeCurrent && <Badge variant="outline" className="font-normal text-ad-muted-foreground">{displayMovie.episodeCurrent}</Badge>}
                    {displayMovie.rating && (
                        <Badge variant="outline" className="font-admin-mono font-normal tabular-nums text-ad-muted-foreground">{displayMovie.rating.toFixed(1)}</Badge>
                    )}
                    {displayMovie.trailerUrl && <Badge variant="outline" className="font-normal text-ad-muted-foreground">Có trailer</Badge>}
                </div>

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-admin-mono text-xs text-ad-muted-foreground">
                    {displayMovie.slug && <span className="truncate max-w-[280px]">{displayMovie.slug}</span>}
                    {displayMovie.externalId && <span>TMDB {displayMovie.externalId}</span>}
                    {displayMovie.genres && displayMovie.genres.length > 0 && (
                        <span className="font-sans">
                            {displayMovie.genres.slice(0, 5).join(', ')}
                            {displayMovie.genres.length > 5 && ` +${displayMovie.genres.length - 5}`}
                        </span>
                    )}
                </div>

                <p className="text-xs text-ad-muted-foreground line-clamp-1 max-w-xl">
                    {displayMovie.description || "Chưa có mô tả"}
                </p>
            </div>

            {/* Actions */}
            <div className="flex items-center gap-0.5 mt-2 md:mt-0 shrink-0">
                <ActionButton
                    label={displayMovie.slug ? 'Đồng bộ từ KKPhim' : 'Không có slug để đồng bộ'}
                    onClick={handleRefresh}
                    disabled={isRefreshing || !displayMovie.slug}
                >
                    <RefreshCw className={cn(isRefreshing && "animate-spin")} />
                </ActionButton>
                <ActionButton label={movie.isActive ? "Ẩn phim" : "Hiện phim"} onClick={onToggleActive}>
                    {movie.isActive ? <Eye /> : <EyeOff />}
                </ActionButton>
                <ActionButton label="Chỉnh sửa" onClick={onEdit}>
                    <Edit2 />
                </ActionButton>
                <ActionButton label="Xóa khỏi danh sách" onClick={onDelete} destructive>
                    <Trash2 />
                </ActionButton>
            </div>
        </Reorder.Item>
    );
}
