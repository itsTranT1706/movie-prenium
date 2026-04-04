'use client';

import React from 'react';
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
    isActive: boolean;
    listKey: string;
}

interface CuratedMovieCardProps {
    movie: AdminCuratedMovie;
    index: number;
    onEdit: () => void;
    onDelete: () => void;
    onToggleActive: () => void;
}

export function CuratedMovieCard({ movie, index, onEdit, onDelete, onToggleActive }: CuratedMovieCardProps) {
    const controls = useDragControls();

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
                "group flex flex-col md:flex-row items-center gap-6 p-4 bg-[#121214] border rounded-2xl transition-all duration-300",
                movie.isActive 
                    ? "border-white/5 hover:border-[#e50914]/30" 
                    : "border-white/5 opacity-60 grayscale-[0.5]"
            )}
        >
            {/* Drag Handle & Index */}
            <div className="hidden md:flex flex-col items-center gap-2 text-zinc-600">
                <div 
                    onPointerDown={(e) => controls.start(e)}
                    className="cursor-grab active:cursor-grabbing p-2 -m-2 hover:text-zinc-400 transition-colors"
                >
                    <GripVertical className="w-5 h-5" />
                </div>
                <span className="text-[10px] font-mono font-bold">{movie.order + 1}</span>
            </div>

            {/* Poster Preview */}
            <div className="relative w-24 md:w-20 aspect-[2/3] rounded-lg overflow-hidden bg-black/50 border border-white/5 flex-shrink-0">
                {movie.posterUrl ? (
                    <img 
                        src={movie.posterUrl} 
                        alt={movie.title} 
                        className="w-full h-full object-cover" 
                    />
                ) : (
                    <div className="w-full h-full flex items-center justify-center">
                        <Film className="w-6 h-6 text-zinc-800" />
                    </div>
                )}
                
                {/* Visual Badges */}
                <div className="absolute top-1 left-1 flex gap-1">
                    <div className="px-1.5 py-0.5 bg-black/60 backdrop-blur-md rounded-[4px] text-[8px] font-bold uppercase tracking-wider text-white border border-white/10">
                        {movie.mediaType === 'MOVIE' ? <Film className="w-2 h-2 inline mr-1" /> : <Tv className="w-2 h-2 inline mr-1" />}
                        {movie.mediaType}
                    </div>
                </div>
            </div>

            {/* Info Section */}
            <div className="flex-1 min-w-0 space-y-1.5 py-1">
                <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-bold text-white truncate max-w-[300px]">{movie.title}</h3>
                    {!movie.isActive && (
                        <span className="px-1.5 py-0.5 bg-zinc-800 text-zinc-400 text-[8px] font-bold uppercase rounded border border-white/5">Đã ẩn</span>
                    )}
                </div>
                
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    {movie.slug && (
                        <div className="flex items-center gap-1 text-[11px] text-zinc-500 font-medium">
                            <Hash className="w-3 h-3 text-[#e50914]" />
                            <span className="text-zinc-400">{movie.slug}</span>
                        </div>
                    )}
                    {movie.ageRating && (
                        <div className="flex items-center gap-1 text-[10px] bg-[#e50914]/10 text-[#e50914] px-1.5 py-0.5 rounded border border-[#e50914]/20 font-bold">
                           {movie.ageRating}
                        </div>
                    )}
                    {movie.externalId && (
                        <div className="flex items-center gap-1.5 text-[10px] text-zinc-500 font-medium font-mono">
                            <span className="text-[9px] bg-white/5 px-1 py-0.5 rounded text-zinc-500 uppercase tracking-tighter">TMDB ID</span>
                            <span className="text-zinc-400">{movie.externalId}</span>
                        </div>
                    )}
                    {movie.rating && (
                         <div className="flex items-center gap-1 text-[10px] bg-yellow-500/10 text-yellow-500 px-1.5 py-0.5 rounded-md font-bold">
                            ★ {movie.rating.toFixed(1)}
                         </div>
                    )}
                    {movie.trailerUrl && (
                        <div className="flex items-center gap-1 text-[9px] bg-red-500/10 text-red-500 px-1.5 py-0.5 rounded-md font-bold uppercase tracking-tighter">
                           <Youtube className="w-3 h-3" />
                           Trailer
                        </div>
                    )}
                </div>

                <p className="text-[11px] text-zinc-600 line-clamp-1 max-w-xl italic">
                    {movie.description || "Không có mô tả..."}
                </p>
            </div>

            {/* Actions */}
            <div className="flex items-center gap-2 mt-4 md:mt-0">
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
