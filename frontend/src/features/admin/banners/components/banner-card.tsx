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
    ExternalLink,
    Play,
    RefreshCw
} from 'lucide-react';
import { cn } from '@/shared/lib/utils';
import { AdminTopBanner } from './banner-management-client';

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
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.2 }}
            className={cn(
                "group flex flex-col md:flex-row items-center gap-6 p-4 bg-[#121214] border rounded-2xl transition-all duration-300",
                banner.isActive 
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
                <span className="text-[10px] font-mono font-bold">{banner.order + 1}</span>
            </div>

            {/* Backdrop Preview */}
            <div className="relative w-full md:w-56 aspect-video rounded-xl overflow-hidden bg-black/50 border border-white/5 flex-shrink-0">
                {banner.backdropUrl ? (
                    <img 
                        src={banner.backdropUrl} 
                        alt={banner.title} 
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" 
                    />
                ) : (
                    <div className="w-full h-full flex items-center justify-center">
                        <Film className="w-8 h-8 text-zinc-800" />
                    </div>
                )}
                
                {/* Visual Badges */}
                <div className="absolute top-2 left-2 flex gap-1.5">
                    <div className="px-2 py-0.5 bg-black/60 backdrop-blur-md rounded text-[9px] font-bold uppercase tracking-wider text-white border border-white/10">
                        {banner.mediaType === 'MOVIE' ? <Film className="w-2.5 h-2.5 inline mr-1" /> : <Tv className="w-2.5 h-2.5 inline mr-1" />}
                        {banner.mediaType}
                    </div>
                </div>

                {/* Rating Badge */}
                {banner.rating && (
                    <div className="absolute bottom-2 right-2 px-2 py-0.5 bg-[#e50914] rounded text-[9px] font-bold text-white shadow-lg shadow-[#e50914]/20">
                        {banner.rating.toFixed(1)} IMDB
                    </div>
                )}
            </div>

            {/* Info Section */}
            <div className="flex-1 min-w-0 space-y-2 py-2">
                <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-bold text-white truncate max-w-[300px]">{banner.title}</h3>
                    {!banner.isActive && (
                        <span className="px-2 py-0.5 bg-zinc-800 text-zinc-400 text-[9px] font-bold uppercase rounded border border-white/5">Đã ẩn</span>
                    )}
                </div>
                
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                    {banner.slug && (
                        <div className="flex items-center gap-1.5 text-xs text-zinc-500 font-medium">
                            <Hash className="w-3.5 h-3.5 text-[#e50914]" />
                            <span className="text-zinc-400">{banner.slug}</span>
                        </div>
                    )}
                    {banner.externalId && (
                        <div className="flex items-center gap-1.5 text-xs text-zinc-500 font-medium font-mono">
                            <span className="text-[10px] bg-white/5 px-1.5 py-0.5 rounded text-zinc-500 uppercase tracking-tighter">TMDB ID</span>
                            <span className="text-zinc-400">{banner.externalId}</span>
                        </div>
                    )}
                </div>

                <p className="text-xs text-zinc-500 line-clamp-1 max-w-xl italic">
                    {banner.description || "Không có mô tả..."}
                </p>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                    {banner.genres?.slice(0, 4).map(genre => (
                        <span key={genre} className="text-[10px] px-2 py-0.5 bg-white/5 border border-white/5 rounded-full text-zinc-400">
                            {genre}
                        </span>
                    ))}
                    {banner.genres?.length > 4 && 
                        <span className="text-[10px] text-zinc-600">+{banner.genres.length - 4} thêm</span>
                    }
                </div>
            </div>

            {/* Actions */}
            <div className="flex items-center gap-2 mt-4 md:mt-0">
                <button 
                    onClick={handleRefresh}
                    disabled={isRefreshing || !banner.slug}
                    title={banner.slug ? 'Đồng bộ từ KKPhim' : 'Không có slug để đồng bộ'}
                    className={cn(
                        "p-2.5 rounded-xl transition-all duration-200",
                        banner.slug
                            ? "bg-white/5 text-zinc-400 hover:text-cyan-400 hover:bg-cyan-500/10 disabled:opacity-40 disabled:cursor-not-allowed"
                            : "bg-white/5 text-zinc-700 cursor-not-allowed opacity-30"
                    )}
                >
                    <RefreshCw className={cn("w-5 h-5", isRefreshing && "animate-spin text-cyan-400")} />
                </button>
                <button 
                    onClick={onToggleActive}
                    title={banner.isActive ? "Ẩn banner" : "Hiện banner"}
                    className={cn(
                        "p-2.5 rounded-xl transition-all duration-200",
                        banner.isActive 
                            ? "bg-white/5 text-zinc-400 hover:text-white hover:bg-white/10" 
                            : "bg-[#e50914]/10 text-[#e50914] hover:bg-[#e50914]/20"
                    )}
                >
                    {banner.isActive ? <Eye className="w-5 h-5" /> : <EyeOff className="w-5 h-5" />}
                </button>
                <button 
                    onClick={onEdit}
                    title="Chỉnh sửa"
                    className="p-2.5 bg-white/5 hover:bg-white/10 text-zinc-400 hover:text-white rounded-xl transition-all duration-200"
                >
                    <Edit2 className="w-5 h-5" />
                </button>
                <button 
                    onClick={onDelete}
                    title="Xóa banner"
                    className="p-2.5 bg-red-500/5 hover:bg-red-500/10 text-red-500/70 hover:text-red-500 rounded-xl transition-all duration-200"
                >
                    <Trash2 className="w-5 h-5" />
                </button>
            </div>
        </Reorder.Item>
    );
}
