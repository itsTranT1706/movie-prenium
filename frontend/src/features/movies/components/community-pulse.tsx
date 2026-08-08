'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Star, Loader2 } from 'lucide-react';
import { movieService } from '@/features/movies/api/movie.service';
import { getWatchUrlId } from '@/shared/lib/utils/movie-url';
import { useAuth } from '@/features/auth';
import { toast } from 'sonner';

interface CommunityPulseProps {
    movie: any;
    comments: any[];
}

const REACTIONS = [
    {
        id: 'MASTERPIECE',
        label: 'Masterpiece',
        score: 10,
        icon: '/rate/rate-5.webp',
        color: 'text-white',
        gradient: 'from-white/80 to-zinc-400'
    },
    {
        id: 'LOVE',
        label: 'Love it',
        score: 8,
        icon: '/rate/rate-4.webp',
        color: 'text-rose-400',
        gradient: 'from-rose-300 to-pink-500'
    },
    {
        id: 'GOOD',
        label: 'Good',
        score: 6,
        icon: '/rate/rate-3.webp',
        color: 'text-emerald-400',
        gradient: 'from-emerald-300 to-teal-500'
    },
    {
        id: 'MEH',
        label: 'Meh',
        score: 4,
        icon: '/rate/rate-2.webp',
        color: 'text-gray-400',
        gradient: 'from-gray-300 to-slate-500'
    }
];

export function CommunityPulse({ movie }: CommunityPulseProps) {
    const { isAuthenticated } = useAuth();
    const [selectedReaction, setSelectedReaction] = useState<string | null>(null);
    const [totalVotes, setTotalVotes] = useState(0);
    const [communityScore, setCommunityScore] = useState(0);
    const [distribution, setDistribution] = useState({ positive: 0, mixed: 0 });
    const [reviews, setReviews] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
    }, []);

    useEffect(() => {
        if (movie?.id || movie?.externalId) {
            loadStats();
        }
    }, [movie?.id, movie?.externalId]);

    useEffect(() => {
        if ((movie?.id || movie?.externalId) && isAuthenticated) {
            loadUserReaction();
        }
    }, [movie?.id, movie?.externalId, isAuthenticated]);

    const loadStats = async () => {
        try {
            const movieId = getWatchUrlId(movie as any) || movie.slug || movie.id;
            const response = await movieService.getReactionStats(movieId);

            if (response.success && response.data) {
                setTotalVotes(response.data.totalVotes);
                setCommunityScore(response.data.averageScore * 10);
                setDistribution(response.data.distribution);
                setReviews(response.data.reviews || []);
            }
        } catch (error) {
            console.error('Failed to load stats', error);
        } finally {
            setLoading(false);
        }
    };

    const loadUserReaction = async () => {
        try {
            const movieId = getWatchUrlId(movie as any) || movie.slug || movie.id;
            const response = await movieService.getMyReaction(movieId);
            if (response.success && response.data) {
                setSelectedReaction(response.data.reaction);
            }
        } catch (error) {
            // Ignore
        }
    };

    const handleViewAllReviews = () => {
        const el = document.getElementById('comments-section');
        if (el) {
            el.scrollIntoView({ behavior: 'smooth' });
        }
        window.dispatchEvent(new CustomEvent('switch-comment-tab', { detail: 'reviews' }));
    };

    return (
        <div className="relative p-[1px] rounded-2xl bg-gradient-to-bl from-amber-400/50 via-amber-500/10 to-transparent max-w-4xl mx-auto mt-6 shadow-2xl overflow-visible">
            <div className="relative overflow-visible rounded-2xl bg-[#0B0C0E] p-6">
                {/* Top-Right Overlay Image (Chat bubbles) */}
                <div className="absolute -top-16 -right-14 w-32 h-32 z-10 pointer-events-none hidden md:block">
                    <img src="/pulse-phephim/review-image.webp" alt="Review Illustration" className="w-full h-full object-contain" />
                </div>

                <div className="flex flex-col gap-4 relative z-0">
                    {/* Main Content Layout */}
                    <div className="flex items-stretch gap-6">
                        {/* Left Column: Popcorn & 0% */}
                        <div className="flex flex-col items-center justify-center flex-shrink-0 w-24">
                            {/* Popcorn Image with Amber Glow */}
                            <div className="relative w-24 h-24 flex items-center justify-center">
                                <div className="absolute inset-0 bg-amber-500/20 rounded-full blur-xl" />
                                <img
                                    src="/pulse-phephim/popcorn.webp"
                                    alt="Popcorn Bucket"
                                    className="relative z-10 w-24 h-24 object-contain"
                                />
                            </div>
                            {loading ? (
                                <div className="h-6 w-12 bg-white/10 rounded animate-pulse -mt-4 relative z-20" />
                            ) : (
                                <span className="text-2xl font-black text-[#FF2E55] -mt-5 relative z-20 leading-none">{Math.round(communityScore)}%</span>
                            )}
                        </div>

                        {/* Vertical Divider */}
                        <div className="w-px bg-zinc-800/80 self-stretch my-1" />

                        {/* Right Column: Title, Reactions & Stars */}
                        <div className="flex-grow flex flex-col justify-between py-1">
                            <div>
                                <h3 className="text-xl font-black text-white tracking-wider uppercase mb-1.5">NHỊP ĐẬP CỘNG ĐỒNG</h3>
                                {loading ? (
                                    <div className="h-6 w-24 bg-white/10 rounded animate-pulse my-0.5" />
                                ) : (
                                    <div className="inline-block px-3 py-1 border border-zinc-800 text-white text-xs font-bold bg-transparent">
                                        {totalVotes} Reactions
                                    </div>
                                )}
                            </div>

                            {loading ? (
                                <div className="flex items-center gap-2 mt-4">
                                    <div className="flex gap-1.5">
                                        {[1, 2, 3, 4, 5].map((s) => (
                                            <div key={s} className="w-5 h-5 rounded bg-white/10 animate-pulse" />
                                        ))}
                                    </div>
                                    <div className="h-4 w-28 bg-white/10 rounded animate-pulse ml-2" />
                                </div>
                            ) : (
                                <div className="flex items-center gap-1.5 mt-4">
                                    {[1, 2, 3, 4, 5].map((star) => {
                                        const ratingValue = star * 20;
                                        const isFilled = communityScore >= ratingValue;
                                        return (
                                            <Star 
                                                key={star} 
                                                className="w-5 h-5" 
                                                fill={isFilled ? "#F5C518" : "none"} 
                                                stroke={isFilled ? "#F5C518" : "#3f3f46"} 
                                                strokeWidth={1.5}
                                            />
                                        );
                                    })}
                                    <span className="text-sm text-zinc-500 ml-2 font-medium">
                                        {totalVotes === 0 ? '(Chưa có đánh giá)' : `(${distribution.positive}% tích cực)`}
                                    </span>
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="w-full h-px bg-zinc-800/40 my-1" />

                    {/* Reviews / Status Section */}
                    <div className="flex items-start gap-4 pl-2">
                        <div className="w-8 h-8 flex-shrink-0">
                            <img 
                                src="/pulse-phephim/loa-phephim.webp" 
                                alt="Megaphone" 
                                className="w-full h-full object-contain" 
                            />
                        </div>
                        <div className="flex-1 pt-1 min-w-0">
                            {loading ? (
                                <div className="space-y-2">
                                    <div className="h-3.5 w-1/3 bg-white/10 rounded animate-pulse" />
                                    <div className="h-3.5 w-2/3 bg-white/10 rounded animate-pulse" />
                                </div>
                            ) : reviews && reviews.length > 0 ? (
                                <div className="animate-in fade-in duration-300">
                                    <div className="flex items-center gap-2 mb-1">
                                        <span className="text-xs font-semibold text-white">{reviews[0].userName}</span>
                                        {REACTIONS.find(r => r.id === reviews[0].reaction) && (
                                            <div className="flex items-center gap-1 bg-white/5 px-1.5 py-0.5 rounded-full border border-white/5 ml-1">
                                                <img
                                                    src={REACTIONS.find(r => r.id === reviews[0].reaction)?.icon}
                                                    alt="Reaction"
                                                    className="w-3 h-3 object-contain"
                                                />
                                            </div>
                                        )}
                                        <span className="text-[10px] text-white/30 ml-auto">
                                            {mounted ? new Date(reviews[0].createdAt).toLocaleDateString() : ''}
                                        </span>
                                    </div>
                                    <p className="text-sm text-white/60 font-light italic leading-relaxed line-clamp-2">
                                        &ldquo;{reviews[0].review}&rdquo;
                                    </p>
                                    <button
                                        onClick={handleViewAllReviews}
                                        className="mt-2 text-[10px] text-white/30 hover:text-white transition-colors uppercase tracking-widest flex items-center gap-1 group/btn"
                                    >
                                        Read all reviews <span className="group-hover/btn:translate-x-0.5 transition-transform">→</span>
                                    </button>
                                </div>
                            ) : (
                                <div className="text-sm text-white/50 italic font-medium leading-relaxed">
                                    Chưa có đánh giá nào. Hãy là người đầu tiên chia sẻ cảm nhận!
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
