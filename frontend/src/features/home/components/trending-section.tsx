'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Flame, Heart, Tag, MessageCircle, TrendingUp, TrendingDown, Minus, ThumbsUp, CornerDownRight } from 'lucide-react';
import { motion } from 'framer-motion';
import { getWatchUrlId } from '@/shared/lib/utils/movie-url';
import { cn } from '@/shared/lib/utils';

interface RankedItem {
    id: string;
    externalId: string;
    slug?: string;
    provider?: string;
    rank: number;
    title: string;
    posterUrl: string;
}

interface HotCategory {
    id: string;
    name: string;
    color: string;
}

interface Comment {
    id: string;
    username: string;
    avatar: string;
    content: string;
    movieTitle: string;
    movieId: string;
    moviePoster?: string | null;
    movieSlug?: string;
    movieExternalId?: string;
    movieProvider?: string;
    isVip?: boolean;
    likeCount?: number;

    parent?: {
        user: {
            name: string;
        };
    };
}

interface TrendingSectionProps {
    trendingItems: RankedItem[];
    favoriteItems: RankedItem[];
    hotCategories: HotCategory[];
    recentComments: Comment[];
    loading?: boolean;
}

export default function TrendingSection({
    trendingItems,
    favoriteItems,
    hotCategories,
    recentComments,
    loading = false,
}: TrendingSectionProps) {
    const [currentIndex, setCurrentIndex] = useState(0);
    const [isHovered, setIsHovered] = useState(false);

    // Auto-advance the comment slider
    useEffect(() => {
        if (loading || recentComments.length === 0 || isHovered) return;

        const interval = setInterval(() => {
            setCurrentIndex((prev) => (prev + 1) % recentComments.length);
        }, 3000);

        return () => clearInterval(interval);
    }, [loading, recentComments.length, isHovered]);

    // Skeleton components
    const MovieSkeleton = () => (
        <div className="flex items-center gap-3 h-[72px] px-2 animate-pulse">
            <div className="w-5 h-5 bg-white/10 rounded" />
            <div className="w-5 h-4 bg-white/10 rounded" />
            <div className="w-10 h-14 bg-white/10 rounded" />
            <div className="flex-1 space-y-2">
                <div className="h-3 bg-white/10 rounded w-3/4" />
                <div className="h-2 bg-white/10 rounded w-1/2" />
            </div>
        </div>
    );

    const CategorySkeleton = () => (
        <div className="flex items-center gap-3 h-[72px] px-2 animate-pulse">
            <div className="w-5 h-5 bg-white/10 rounded" />
            <div className="w-5 h-4 bg-white/10 rounded" />
            <div className="w-20 h-6 bg-white/10 rounded-full" />
        </div>
    );

    const CommentSkeleton = () => (
        <div className="flex gap-3 h-[72px] px-3 items-center bg-white/5 rounded-xl border border-white/5 animate-pulse">
            <div className="w-8 h-8 rounded-full bg-white/10 flex-shrink-0" />
            <div className="flex-1 space-y-2">
                <div className="h-3 bg-white/10 rounded w-1/3" />
                <div className="h-2 bg-white/10 rounded w-full" />
                <div className="h-2 bg-white/10 rounded w-1/2" />
            </div>
        </div>
    );

    const getTrendIcon = (index: number) => {
        if (index === 1) return <TrendingUp className="w-4 h-4 text-lime-400" />;
        if (index === 2 || index === 3) return <TrendingDown className="w-4 h-4 text-pink-500" />;
        return <Minus className="w-4 h-4 text-gray-600" />;
    };

    return (
        <section className="hidden lg:block py-4 lg:py-6 bg-[#0a0a0a]">
            <div className="w-full px-4 md:px-12 lg:px-16 2xl:px-12">
                <div className="border-t border-white/10 pt-4 mb-4" />

                {/* Mobile Section (Simplified) */}
                <div className="lg:hidden -mx-4 md:-mx-12 px-4 md:px-12 overflow-x-auto scrollbar-hide">
                    <div className="flex gap-4 pb-2">
                        {/* Render simple titles for brevity in this view */}
                        <div className="flex-shrink-0 w-[240px]">
                            <h3 className="text-xs font-bold text-white uppercase mb-2">Bình Luận Mới</h3>
                            <div className="space-y-1">
                                {recentComments.slice(0, 5).map(c => (
                                    <div key={c.id} className="text-[10px] text-zinc-400 line-clamp-1">
                                        {c.username}: {c.content}
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Desktop Section */}
                <div className="hidden lg:grid grid-cols-4 divide-x divide-white/10">
                    {/* Column 1: Sôi Nổi */}
                    <div className="pr-5">
                        <div className="flex items-center gap-2 mb-3">
                            <Flame className="w-4 h-4 text-orange-500" />
                            <h3 className="text-sm font-bold text-white uppercase tracking-wider">Sôi Nổi Nhất</h3>
                        </div>
                        <div className="flex flex-col gap-2">
                            {loading ? Array.from({ length: 5 }).map((_, i) => <MovieSkeleton key={i} />) : (
                                trendingItems.map((item, index) => (
                                    <Link key={item.id} href={`/movies/${getWatchUrlId(item as any) || item.externalId || item.id}`} className="flex items-center gap-3 h-[72px] px-2 hover:bg-white/5 rounded-lg transition-colors group">
                                        <span className="text-lg font-bold text-gray-500 w-5 font-mono">{item.rank}</span>
                                        <div className="w-5 flex justify-center">{getTrendIcon(index)}</div>
                                        <img src={item.posterUrl} alt={item.title} className="w-10 h-14 rounded object-cover" />
                                        <span className="text-xs font-medium text-gray-300 group-hover:text-white line-clamp-2">{item.title}</span>
                                    </Link>
                                ))
                            )}
                        </div>
                    </div>

                    {/* Column 2: Yêu Thích */}
                    <div className="px-5">
                        <div className="flex items-center gap-2 mb-3">
                            <Heart className="w-4 h-4 text-pink-500" />
                            <h3 className="text-sm font-bold text-white uppercase tracking-wider">Yêu Thích Nhất</h3>
                        </div>
                        <div className="flex flex-col gap-2">
                            {loading ? Array.from({ length: 5 }).map((_, i) => <MovieSkeleton key={i} />) : (
                                favoriteItems.map((item, index) => (
                                    <Link key={item.id} href={`/movies/${getWatchUrlId(item as any) || item.externalId || item.id}`} className="flex items-center gap-3 h-[72px] px-2 hover:bg-white/5 rounded-lg transition-colors group">
                                        <span className="text-lg font-bold text-gray-500 w-5 font-mono">{item.rank}</span>
                                        <div className="w-5 flex justify-center">{getTrendIcon(index)}</div>
                                        <img src={item.posterUrl} alt={item.title} className="w-10 h-14 rounded object-cover" />
                                        <span className="text-xs font-medium text-gray-300 group-hover:text-white line-clamp-2">{item.title}</span>
                                    </Link>
                                ))
                            )}
                        </div>
                    </div>

                    {/* Column 3: Hot Category */}
                    <div className="px-5">
                        <div className="flex items-center gap-2 mb-3">
                            <Tag className="w-4 h-4 text-emerald-500" />
                            <h3 className="text-sm font-bold text-white uppercase tracking-wider">Thể Loại Hot</h3>
                        </div>
                        <div className="flex flex-col gap-2">
                             {loading ? Array.from({ length: 5 }).map((_, i) => <CategorySkeleton key={i} />) : (
                                hotCategories.slice(0, 5).map((category, index) => (
                                    <Link key={category.id} href={`/genre/${category.id}`} className="flex items-center gap-3 h-[72px] px-2 hover:bg-white/5 rounded-lg transition-colors group">
                                        <span className="text-lg font-bold text-gray-600 group-hover:text-gray-500 w-5 text-right font-mono">{index + 1}.</span>
                                        <div className="w-5 flex justify-center">{getTrendIcon(index)}</div>
                                        <span className={cn("px-4 py-2 rounded-full text-xs font-bold text-white shadow-md", category.color)}>
                                            {category.name}
                                        </span>
                                    </Link>
                                ))
                             )}
                        </div>
                    </div>

                    {/* Column 4: New Comments (Step Carousel) */}
                    <div className="pl-5 overflow-hidden">
                        <div className="flex items-center gap-2 mb-3">
                            <MessageCircle className="w-4 h-4 text-blue-500" />
                            <h3 className="text-sm font-bold text-white uppercase tracking-wider">Bình Luận Mới</h3>
                        </div>
                        <div 
                            className="h-[392px] overflow-hidden relative"
                            onMouseEnter={() => setIsHovered(true)}
                            onMouseLeave={() => setIsHovered(false)}
                        >
                            <motion.div 
                                className="flex flex-col gap-2"
                                animate={{ y: -(currentIndex * 80) }}
                                transition={{ type: "spring", stiffness: 100, damping: 20, mass: 0.8 }}
                            >
                                {loading ? Array.from({ length: 5 }).map((_, i) => <CommentSkeleton key={i} />) : (
                                    recentComments.map((comment, idx) => (
                                        <div key={`${comment.id}-${idx}`} className="flex gap-3 h-[72px] px-3 items-center bg-white/5 hover:bg-white/10 rounded-xl border border-white/5 transition-colors flex-shrink-0">
                                            <img src={comment.avatar} alt={comment.username} className="w-8 h-8 rounded-full object-cover border border-white/10" />
                                            <div className="min-w-0 flex-1">
                                                <div className="flex flex-wrap items-center gap-2 mb-0.5">
                                                    <span className="text-xs font-medium text-white">{comment.username}</span>
                                                    {comment.isVip && <span className="text-[8px] px-1.5 py-0.5 bg-yellow-500/20 text-yellow-400 rounded font-bold">VIP</span>}
                                                    {comment.parent && (
                                                        <div className="flex items-center gap-1 text-[10px] text-gray-500">
                                                            <CornerDownRight className="w-2.5 h-2.5" />
                                                            <span>Trả lời <span className="text-gray-400 font-medium">{comment.parent.user.name}</span></span>
                                                        </div>
                                                    )}
                                                </div>
                                                <p className="text-xs text-gray-300 line-clamp-1 mb-0.5 leading-normal">{comment.content}</p>
                                                <div className="flex items-center gap-2">
                                                    <Link 
                                                        href={`/movies/${getWatchUrlId({ id: comment.movieId, externalId: comment.movieExternalId, slug: comment.movieSlug, provider: comment.movieProvider } as any) || comment.movieSlug}`} 
                                                        className="text-[9px] text-gray-500 hover:text-gray-300 truncate"
                                                    >
                                                        via {comment.movieTitle}
                                                    </Link>
                                                    {comment.likeCount !== undefined && comment.likeCount > 0 && (
                                                        <div className="flex items-center gap-1">
                                                            <span className="w-0.5 h-0.5 rounded-full bg-gray-600" />
                                                            <div className="flex items-center gap-0.5 text-[9px] text-gray-500">
                                                                <ThumbsUp className="w-2.5 h-2.5" />
                                                                <span className="font-medium">{comment.likeCount}</span>
                                                            </div>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                            {comment.moviePoster && (
                                                <Link 
                                                    href={`/movies/${getWatchUrlId({ id: comment.movieId, externalId: comment.movieExternalId, slug: comment.movieSlug, provider: comment.movieProvider } as any) || comment.movieSlug}`} 
                                                    className="flex-shrink-0"
                                                >
                                                    <img src={comment.moviePoster} alt={comment.movieTitle} className="w-8 h-10 rounded shadow-sm object-cover" />
                                                </Link>
                                            )}
                                        </div>
                                    ))
                                )}
                            </motion.div>
                            
                            {/* Layer gradient fade */}
                            <div className="absolute inset-x-0 top-0 h-10 bg-gradient-to-b from-[#0a0a0a] to-transparent pointer-events-none z-10" />
                            <div className="absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-[#0a0a0a] to-transparent pointer-events-none z-10" />
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}
