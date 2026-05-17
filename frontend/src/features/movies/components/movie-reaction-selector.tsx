'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { movieService } from '@/features/movies/api/movie.service';
import { useAuth } from '@/features/auth';
import { toast } from 'sonner';
import { X, Star } from 'lucide-react';

interface MovieReactionSelectorProps {
    movieId: string;
    movieTitle?: string;
    moviePoster?: string;
    movieBackdrop?: string;
}

const REACTIONS = [
    {
        id: 'MASTERPIECE',
        label: 'Masterpiece',
        score: 10,
        icon: 'https://raw.githubusercontent.com/Tarikul-Islam-Anik/Animated-Fluent-Emojis/master/Emojis/Smilies/Star-Struck.png',
    },
    {
        id: 'LOVE',
        label: 'Love it',
        score: 8,
        icon: 'https://raw.githubusercontent.com/Tarikul-Islam-Anik/Animated-Fluent-Emojis/master/Emojis/Smilies/Smiling%20Face%20with%20Hearts.png',
    },
    {
        id: 'GOOD',
        label: 'Good',
        score: 6,
        icon: 'https://raw.githubusercontent.com/Tarikul-Islam-Anik/Animated-Fluent-Emojis/master/Emojis/Hand%20gestures/Thumbs%20Up.png',
    },
    {
        id: 'MEH',
        label: 'Meh',
        score: 4,
        icon: 'https://raw.githubusercontent.com/Tarikul-Islam-Anik/Animated-Fluent-Emojis/master/Emojis/Smilies/Neutral%20Face.png',
    }
];

export function MovieReactionSelector({ movieId, movieTitle, moviePoster, movieBackdrop }: MovieReactionSelectorProps) {
    const { isAuthenticated } = useAuth();
    const [selectedReaction, setSelectedReaction] = useState<string | null>(null);
    const [showReviewPanel, setShowReviewPanel] = useState(false);
    const [pendingReaction, setPendingReaction] = useState<typeof REACTIONS[0] | null>(null);
    const [reviewText, setReviewText] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    useEffect(() => {
        if (movieId && isAuthenticated) {
            loadUserReaction();
        }
    }, [movieId, isAuthenticated]);

    useEffect(() => {
        if (showReviewPanel) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = '';
        }
        return () => {
            document.body.style.overflow = '';
        };
    }, [showReviewPanel]);

    const loadUserReaction = async () => {
        try {
            const response = await movieService.getMyReaction(movieId);
            if (response.success && response.data) {
                setSelectedReaction(response.data.reaction);
            }
        } catch (error) {
            // Ignore error
        }
    };

    const handleReactionClick = (reaction: typeof REACTIONS[0]) => {
        if (!isAuthenticated) {
            toast.error('Vui lòng đăng nhập để đánh giá phim');
            return;
        }

        setPendingReaction(reaction);
        setReviewText('');
        setShowReviewPanel(true);
    };

    const submitReaction = async (includeReview: boolean) => {
        if (!pendingReaction) return;

        const previousReaction = selectedReaction;
        setSelectedReaction(pendingReaction.id);
        setShowReviewPanel(false);
        setIsSubmitting(true);

        try {
            const review = includeReview && reviewText.trim() ? reviewText.trim() : undefined;
            const response = await movieService.reactToMovie(
                movieId,
                pendingReaction.id,
                pendingReaction.score,
                review
            );
            if (response.success) {
                toast.success(includeReview && review ? 'Đã gửi đánh giá và nhận xét!' : 'Đã gửi đánh giá!');
            } else {
                toast.error(response.error || 'Lỗi khi gửi đánh giá');
                setSelectedReaction(previousReaction);
            }
        } catch (error) {
            toast.error('Lỗi khi gửi đánh giá');
            setSelectedReaction(previousReaction);
        } finally {
            setIsSubmitting(false);
            setPendingReaction(null);
            setReviewText('');
        }
    };

    const handleSkip = () => {
        submitReaction(false);
    };

    const handleSubmitWithReview = () => {
        submitReaction(true);
    };

    const handleClose = () => {
        setShowReviewPanel(false);
        setPendingReaction(null);
        setReviewText('');
    };

    return (
        <>
            <div className="flex flex-col items-center lg:items-end">
                <span className="text-xs text-zinc-500 mb-2 font-medium">Đánh giá phim</span>
                <div className="flex items-center gap-3 bg-white/5 px-4 py-2 rounded-full border border-white/5 backdrop-blur-sm">
                    {REACTIONS.map((reaction) => (
                        <button
                            key={reaction.id}
                            onClick={() => handleReactionClick(reaction)}
                            disabled={isSubmitting}
                            className={`group relative flex flex-col items-center gap-1 transition-all duration-300 cursor-pointer disabled:opacity-50 ${selectedReaction === reaction.id
                                ? 'scale-125 opacity-100'
                                : 'opacity-60 hover:opacity-100 hover:scale-110'
                                }`}
                            title={reaction.label}
                        >
                            <div className="relative w-8 h-8">
                                <img
                                    src={reaction.icon}
                                    alt={reaction.label}
                                    className="w-full h-full object-contain filter drop-shadow-md"
                                />
                                {selectedReaction === reaction.id && (
                                    <motion.div
                                        layoutId="active-reaction-glow"
                                        className="absolute inset-0 bg-white/20 blur-lg rounded-full -z-10"
                                        transition={{ duration: 0.3 }}
                                    />
                                )}
                            </div>
                        </button>
                    ))}
                </div>
            </div>

            <AnimatePresence>
                {showReviewPanel && pendingReaction && (
                    <>
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={handleClose}
                            className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-sm"
                        />

                        <motion.div
                            initial={{ y: 20, opacity: 0 }}
                            animate={{ y: 0, opacity: 1 }}
                            exit={{ y: 20, opacity: 0 }}
                            className="fixed inset-0 z-[101] flex items-center justify-center p-4 pointer-events-auto"
                        >
                            <div className="relative w-full max-w-[480px] bg-zinc-950 rounded-xl overflow-hidden shadow-[0_0_80px_-20px_rgba(0,0,0,0.8)] border border-white/10 flex flex-col pointer-events-auto">

                                {/* Hero Backdrop Area - Top Half */}
                                <div className="relative h-[260px] w-full overflow-hidden">
                                    {/* Backdrop Image */}
                                    <img
                                        src={movieBackdrop || moviePoster}
                                        alt=""
                                        className="absolute inset-0 w-full h-full object-cover scale-105"
                                    />

                                    {/* Cinematic Overlays */}
                                    <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-zinc-950/40 to-transparent" />
                                    <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-transparent to-transparent" />

                                    {/* Top Header Controls */}
                                    <div className="relative z-10 p-6 flex justify-between items-start">
                                        <div>
                                            <h2 className="text-lg font-bold text-white drop-shadow-md uppercase tracking-wider">
                                                Đánh giá phim
                                            </h2>
                                            {movieTitle && (
                                                <p className="text-white/60 text-xs truncate max-w-[300px] font-medium italic">
                                                    {movieTitle}
                                                </p>
                                            )}
                                        </div>
                                        <button
                                            onClick={handleClose}
                                            className="p-1.5 text-white/50 hover:text-white transition-colors bg-black/20 rounded-full backdrop-blur-md"
                                        >
                                            <X className="w-4 h-4" />
                                        </button>
                                    </div>
                                </div>

                                {/* Professional Cinematic Award Graphic - Overlapping Backdrop (Locked) */}
                                <div
                                    className="relative w-full max-w-[320px] mx-auto aspect-[3/2] flex items-center justify-center -mt-24 z-40 group pointer-events-none select-none"
                                    onContextMenu={(e) => e.preventDefault()}
                                >

                                    {/* Main Award Image - Non-interactive */}
                                    <img
                                        src="/award-reviews.png"
                                        alt="Award Frame"
                                        draggable="false"
                                        className="absolute inset-0 w-full h-full object-contain drop-shadow-[0_15px_35px_rgba(0,0,0,0.8)]"
                                    />

                                    {/* Central Emoji - Precise Positioning */}
                                    <motion.div
                                        initial={{ scale: 0.5, opacity: 0 }}
                                        animate={{ scale: 1, opacity: 1 }}
                                        transition={{ delay: 0.2, type: "spring", stiffness: 200 }}
                                        className="relative z-10 w-[24.5%] aspect-square -mt-[12.8%] -ml-[0.5%] rounded-full flex items-center justify-center overflow-hidden"
                                    >
                                        <div className="absolute inset-0 bg-black/40 blur-sm" />
                                        <img
                                            src={pendingReaction.icon}
                                            alt={pendingReaction.label}
                                            draggable="false"
                                            className="w-[85%] h-[85%] relative z-10 drop-shadow-[0_10px_20px_rgba(0,0,0,0.8)] transform group-hover:scale-110 transition-transform duration-500"
                                        />
                                    </motion.div>
                                </div>

                                {/* Premium Award Typography - Simplified */}
                                <div className="mt-1 mb-2 text-center relative z-30">
                                    <h3 className="text-3xl font-serif text-[#FDE68A] uppercase tracking-[0.3em] font-medium leading-none drop-shadow-[0_4px_10px_rgba(0,0,0,0.5)]">
                                        {pendingReaction.label}
                                    </h3>
                                    <p className="mt-3 text-[11px] text-zinc-500 uppercase tracking-[0.5em] font-medium">
                                        {pendingReaction.score} / 10
                                    </p>
                                </div>

                                {/* Form Area - Tightened */}
                                <div className="p-8 pt-0 space-y-6">
                                    <div className="space-y-2">
                                        <label className="text-[12px] font-semibold text-zinc-400">
                                            Nhận xét (không bắt buộc)
                                        </label>
                                        <textarea
                                            value={reviewText}
                                            onChange={(e) => setReviewText(e.target.value)}
                                            placeholder="Bạn cảm thấy thế nào về bộ phim này?..."
                                            className="w-full h-24 px-4 py-3 bg-white/[0.02] border border-white/10 rounded-xl text-white placeholder-zinc-700 resize-none focus:outline-none focus:border-white/20 focus:bg-white/[0.04] transition-all text-sm"
                                            maxLength={500}
                                        />
                                    </div>

                                    <div className="flex gap-3">
                                        <button
                                            onClick={handleSkip}
                                            className="flex-1 py-3 bg-white/5 hover:bg-white/10 text-zinc-400 hover:text-white rounded-xl text-xs font-bold uppercase tracking-widest transition-all border border-white/5"
                                        >
                                            Bỏ qua
                                        </button>
                                        <button
                                            onClick={handleSubmitWithReview}
                                            className={`flex-[1.5] py-3 rounded-xl text-xs font-bold uppercase tracking-widest transition-all shadow-xl ${reviewText.trim()
                                                    ? 'bg-white text-black hover:bg-zinc-200'
                                                    : 'bg-zinc-900 text-zinc-600 pointer-events-none'
                                                }`}
                                        >
                                            Gửi đánh giá
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </motion.div>
                    </>
                )}
            </AnimatePresence>
        </>
    );
}
