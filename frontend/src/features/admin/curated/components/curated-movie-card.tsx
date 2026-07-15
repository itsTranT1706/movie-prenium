'use client';

import React, { useState } from 'react';
import { motion, Reorder, useDragControls } from 'framer-motion';
import { 
    Edit2, 
    Trash2, 
    Eye, 
    EyeOff, 
    GripVertical, 
    Film, 
    Tv, 
    Hash,
    Youtube,
    RefreshCw,
} from 'lucide-react';
import { cn } from '@/shared/lib/utils';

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

const CATEGORY_MAP: Record<string, { label: string, color: string }> = {
    'KOREA': { label: 'Hàn Quốc', color: 'bg-blue-500/10 text-blue-400 border-blue-500/20' },
    'CHINA': { label: 'Trung Quốc', color: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' },
    'USUK': { label: 'Âu Mỹ', color: 'bg-amber-500/10 text-amber-400 border-amber-500/20' },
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
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.2 }}
            className={cn(
                "relative group flex flex-col md:flex-row items-center gap-6 p-4 bg-[#121214] border rounded-2xl transition-all duration-300",
                movie.isActive 
                    ? "border-white/5 hover:border-[#e50914]/30" 
                    : "border-white/5 opacity-60 grayscale-[0.5]"
            )}
        >
            {/* Selection Checkbox */}
            <div className="absolute md:relative top-4 left-4 md:top-auto md:left-auto z-10 flex items-center justify-center flex-shrink-0 p-1.5 -m-1.5">
                <input 
                    type="checkbox"
                    checked={isSelected}
                    onChange={(e) => onSelectChange?.(e.target.checked)}
                    className="w-5 h-5 rounded border-white/10 bg-white/5 text-[#e50914] focus:ring-0 focus:ring-offset-0 cursor-pointer accent-[#e50914] transition-all hover:border-[#e50914]/50"
                />
            </div>

            {/* Drag Handle & Index */}
            <div className="hidden md:flex flex-col items-center gap-2 text-zinc-600">
                <div 
                    onPointerDown={(e) => controls.start(e)}
                    className="cursor-grab active:cursor-grabbing p-2 -m-2 hover:text-zinc-400 transition-colors"
                >
                    <GripVertical className="w-5 h-5" />
                </div>
                <span className="text-[10px] font-mono font-bold">{index + 1}</span>
            </div>

            {/* Poster Preview */}
            <div className="relative w-24 md:w-20 aspect-[2/3] rounded-lg overflow-hidden bg-black/50 border border-white/5 flex-shrink-0">
                {displayMovie.posterUrl ? (
                    <img 
                        src={displayMovie.posterUrl} 
                        alt={displayMovie.title} 
                        className="w-full h-full object-cover" 
                    />
                ) : (
                    <div className="w-full h-full flex items-center justify-center">
                        <Film className="w-6 h-6 text-zinc-800" />
                    </div>
                )}
                
                {/* Visual Badges */}
                <div className="absolute top-1 left-1 flex flex-col gap-1">
                    <div className="px-1.5 py-0.5 bg-black/60 backdrop-blur-md rounded-[4px] text-[8px] font-bold uppercase tracking-wider text-white border border-white/10">
                        {displayMovie.mediaType === 'MOVIE' ? <Film className="w-2 h-2 inline mr-1" /> : <Tv className="w-2 h-2 inline mr-1" />}
                        {displayMovie.mediaType || 'MOVIE'}
                    </div>
                    {categoryInfo && (
                        <div className={cn("px-1.5 py-0.5 backdrop-blur-md rounded-[4px] text-[7px] font-black uppercase tracking-tight border", categoryInfo.color)}>
                            {categoryInfo.label}
                        </div>
                    )}
                </div>
            </div>

            {/* Info Section */}
            <div className="flex-1 min-w-0 space-y-1.5 py-1">
                <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-bold text-white truncate max-w-[300px]">{displayMovie.title}</h3>
                    {categoryInfo && (
                        <span className={cn("px-1.5 py-0.5 text-[9px] font-black uppercase rounded border", categoryInfo.color)}>
                            {categoryInfo.label}
                        </span>
                    )}
                    {!movie.isActive && (
                        <span className="px-1.5 py-0.5 bg-zinc-800 text-zinc-400 text-[8px] font-bold uppercase rounded border border-white/5">Đã ẩn</span>
                    )}
                </div>
                
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    {displayMovie.slug && (
                        <div className="flex items-center gap-1 text-[11px] text-zinc-500 font-medium">
                            <Hash className="w-3 h-3 text-[#e50914]" />
                            <span className="text-zinc-400">{displayMovie.slug}</span>
                        </div>
                    )}
                    {displayMovie.ageRating && (
                        <div className="flex items-center gap-1 text-[10px] bg-[#e50914]/10 text-[#e50914] px-1.5 py-0.5 rounded border border-[#e50914]/20 font-bold">
                           {displayMovie.ageRating}
                        </div>
                    )}
                    {displayMovie.episodeCurrent && (
                        <div className="flex items-center gap-1 text-[10px] bg-blue-500/10 text-blue-500 px-1.5 py-0.5 rounded border border-blue-500/20 font-bold">
                           {displayMovie.episodeCurrent}
                        </div>
                    )}
                    {displayMovie.externalId && (
                        <div className="flex items-center gap-1.5 text-[10px] text-zinc-500 font-medium font-mono">
                            <span className="text-[9px] bg-white/5 px-1 py-0.5 rounded text-zinc-500 uppercase tracking-tighter">TMDB ID</span>
                            <span className="text-zinc-400">{displayMovie.externalId}</span>
                        </div>
                    )}
                    {displayMovie.rating && (
                         <div className="flex items-center gap-1 text-[10px] bg-yellow-500/10 text-yellow-500 px-1.5 py-0.5 rounded-md font-bold">
                            ★ {displayMovie.rating.toFixed(1)}
                         </div>
                    )}
                    {displayMovie.trailerUrl && (
                        <div className="flex items-center gap-1 text-[9px] bg-red-500/10 text-red-500 px-1.5 py-0.5 rounded-md font-bold uppercase tracking-tighter">
                           <Youtube className="w-3 h-3" />
                           Trailer
                        </div>
                    )}
                </div>
                
                {displayMovie.genres && displayMovie.genres.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                        {displayMovie.genres.slice(0, 5).map((genre: string, idx: number) => (
                            <span 
                                key={idx} 
                                className="px-2 py-0.5 bg-zinc-800/50 text-zinc-500 text-[9px] font-medium rounded-full border border-white/5 group-hover:border-zinc-700 transition-colors"
                            >
                                {genre}
                            </span>
                        ))}
                        {displayMovie.genres.length > 5 && (
                            <span className="text-[9px] text-zinc-600 font-mono">+{displayMovie.genres.length - 5}</span>
                        )}
                    </div>
                )}

                <p className="text-[11px] text-zinc-600 line-clamp-1 max-w-xl italic">
                    {displayMovie.description || "Không có mô tả..."}
                </p>
            </div>

            {/* Actions */}
            <div className="flex items-center gap-2 mt-4 md:mt-0">
                <button 
                    onClick={handleRefresh}
                    disabled={isRefreshing || !displayMovie.slug}
                    title={displayMovie.slug ? 'Đồng bộ từ KKPhim' : 'Không có slug để đồng bộ'}
                    className={cn(
                        "p-2 rounded-xl transition-all duration-200",
                        displayMovie.slug
                            ? "bg-white/5 text-zinc-400 hover:text-cyan-400 hover:bg-cyan-500/10 disabled:opacity-40 disabled:cursor-not-allowed"
                            : "bg-white/5 text-zinc-700 cursor-not-allowed opacity-30"
                    )}
                >
                    <RefreshCw className={cn("w-4 h-4", isRefreshing && "animate-spin text-cyan-400")} />
                </button>
                <button 
                    onClick={onToggleActive}
                    title={movie.isActive ? "Ẩn phim" : "Hiện phim"}
                    className={cn(
                        "p-2 rounded-xl transition-all duration-200",
                        movie.isActive 
                            ? "bg-white/5 text-zinc-400 hover:text-white hover:bg-white/10" 
                            : "bg-[#e50914]/10 text-[#e50914] hover:bg-[#e50914]/20"
                    )}
                >
                    {movie.isActive ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                </button>
                <button 
                    onClick={onEdit}
                    title="Chỉnh sửa"
                    className="p-2 bg-white/5 hover:bg-white/10 text-zinc-400 hover:text-white rounded-xl transition-all duration-200"
                >
                    <Edit2 className="w-4 h-4" />
                </button>
                <button 
                    onClick={onDelete}
                    title="Xóa khỏi danh sách"
                    className="p-2 bg-red-500/5 hover:bg-red-500/10 text-red-500/70 hover:text-red-500 rounded-xl transition-all duration-200"
                >
                    <Trash2 className="w-4 h-4" />
                </button>
            </div>
        </Reorder.Item>
    );
}
