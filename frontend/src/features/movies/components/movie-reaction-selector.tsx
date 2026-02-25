'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { movieService } from '@/features/movies/api/movie.service';
import { useAuth } from '@/features/auth';
import { toast } from 'sonner';
import { X, Send, SkipForward } from 'lucide-react';

interface MovieReactionSelectorProps {
    movieId: string;
    movieTitle?: string;
    moviePoster?: string;
}

// 3D Animated Emoji data
const REACTIONS = [
    {
        id: 'MASTERPIECE',
        label: 'Masterpiece',
        score: 10,
        icon: 'https://raw.githubusercontent.com/Tarikul-Islam-Anik/Animated-Fluent-Emojis/master/Emojis/Smilies/Star-Struck.png',
        color: 'text-amber-400',
    },
    {
        id: 'LOVE',
        label: 'Love it',
        score: 8,
        icon: 'https://raw.githubusercontent.com/Tarikul-Islam-Anik/Animated-Fluent-Emojis/master/Emojis/Smilies/Smiling%20Face%20with%20Hearts.png',
        color: 'text-rose-400',
    },
    {
        id: 'GOOD',
        label: 'Good',
        score: 6,
        icon: 'https://raw.githubusercontent.com/Tarikul-Islam-Anik/Animated-Fluent-Emojis/master/Emojis/Hand%20gestures/Thumbs%20Up.png',
        color: 'text-emerald-400',
    },
    {
        id: 'MEH',
        label: 'Meh',
        score: 4,
        icon: 'https://raw.githubusercontent.com/Tarikul-Islam-Anik/Animated-Fluent-Emojis/master/Emojis/Smilies/Neutral%20Face.png',
        color: 'text-gray-400',
    }
];

export function MovieReactionSelector({ movieId, movieTitle, moviePoster }: MovieReactionSelectorProps) {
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

    // Lock body scroll when panel is open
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
                <span className="text-xs text-gray-400 mb-2 font-medium">Đánh giá phim</span>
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
                                        className="absolute inset-0 bg-white/30 blur-lg rounded-full -z-10"
                                        transition={{ duration: 0.3 }}
                                    />
                                )}
                            </div>
                        </button>
                    ))}
                </div>
            </div>

            {/* Cinematic Review Panel */}
            <AnimatePresence>
                {showReviewPanel && pendingReaction && (
                    <>
                        {/* Backdrop overlay */}
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={handleClose}
                            className="fixed inset-0 z-50 bg-black/80"
                        />

                        {/* Desktop: Centered Cinematic Modal */}
                        <motion.div
                            initial={{ scale: 0.95, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.95, opacity: 0 }}
                            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
                            className="fixed inset-0 z-50 hidden md:flex items-center justify-center p-4"
                        >
                            <div className="relative w-full max-w-[480px] bg-[#0a0a0a] rounded-3xl overflow-hidden shadow-2xl border border-white/5 flex flex-col">

                                {/* Header */}
                                <div className="flex items-start justify-between p-6 pb-4">
                                    <div>
                                        <h2 className="text-2xl font-bold text-white mb-1">
                                            Đánh giá phim
                                        </h2>
                                        {movieTitle && (
                                            <p className="text-zinc-400 text-sm truncate max-w-[280px]">
                                                {movieTitle}
                                            </p>
                                        )}
                                    </div>
                                    <button
                                        onClick={handleClose}
                                        className="p-2 text-zinc-400 hover:text-white rounded-full transition-all cursor-pointer"
                                    >
                                        <X className="w-6 h-6" />
                                    </button>
                                </div>

                                <div className="p-6 pt-0 flex flex-col gap-6">
                                    {/* Selected Reaction Display */}
                                    <div className="flex items-center gap-6 p-5 bg-[#141414] rounded-2xl border border-white/5">
                                        <div className="relative">
                                            <div className="absolute inset-0 bg-amber-500/20 blur-2xl rounded-full" />
                                            <img
                                                src={pendingReaction.icon}
                                                alt={pendingReaction.label}
                                                className="relative w-[84px] h-[84px] drop-shadow-2xl"
                                            />
                                        </div>
                                        <div>
                                            <h3 className="text-2xl font-bold text-white mb-2">
                                                {pendingReaction.label}
                                            </h3>
                                            <div className="flex items-center gap-3">
                                                <div className="flex gap-1.5">
                                                    {[...Array(5)].map((_, i) => {
                                                        const isFilled = i < pendingReaction.score / 2;
                                                        return (
                                                            <div
                                                                key={i}
                                                                className={`w-3.5 h-3.5 rounded-full ${isFilled ? 'bg-[#ffc107] shadow-[0_0_8px_rgba(255,193,7,0.5)]' : 'bg-[#333]'}`}
                                                            />
                                                        );
                                                    })}
                                                </div>
                                                <span className="text-lg text-[#ffc107] font-bold tracking-wide">
                                                    {pendingReaction.score}/10
                                                </span>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Review Input */}
                                    <div className="flex flex-col mb-1">
                                        <label className="text-[15px] font-bold text-white mb-3">
                                            Chia sẻ cảm nhận của bạn
                                        </label>
                                        <div className="flex flex-col gap-2.5">
                                            <textarea
                                                value={reviewText}
                                                onChange={(e) => setReviewText(e.target.value)}
                                                placeholder="Bộ phim này khiến bạn cảm thấy như thế nào..."
                                                className="w-full h-[140px] px-5 py-4 bg-transparent border border-[#ffc107]/40 rounded-[14px] text-white placeholder-[#666] resize-none focus:outline-none focus:border-[#ffc107] focus:ring-1 focus:ring-[#ffc107] transition-all shadow-inner shadow-black/20"
                                                maxLength={500}
                                            />
                                            <div className="flex justify-between items-center px-1">
                                                <span className="text-[13px] text-[#888]">
                                                    Tùy chọn - bạn có thể bỏ qua
                                                </span>
                                                <span className={`text-[13px] font-medium ${reviewText.length > 400 ? 'text-amber-400' : 'text-[#888]'}`}>
                                                    {reviewText.length}/500
                                                </span>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Actions */}
                                    <div className="flex gap-3 mt-1">
                                        <button
                                            onClick={handleSkip}
                                            className="flex-1 flex items-center justify-center gap-2.5 px-6 py-3.5 bg-transparent border border-white/10 hover:bg-white/5 text-white rounded-[14px] text-[15px] font-medium transition-all cursor-pointer outline-none"
                                        >
                                            <SkipForward className="w-[18px] h-[18px] text-white" />
                                            Bỏ qua
                                        </button>
                                        <button
                                            onClick={handleSubmitWithReview}
                                            className={`flex-1 flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-[14px] text-[15px] font-medium transition-all outline-none cursor-pointer ${reviewText.trim()
                                                    ? 'bg-[#333333] hover:bg-[#444444] text-white'
                                                    : 'bg-[#2a2a2a] text-[#888888] pointer-events-none'
                                                }`}
                                        >
                                            <Send className="w-[18px] h-[18px]" />
                                            Gửi đánh giá
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </motion.div>

                        {/* Mobile: Cinematic Bottom Sheet */}
                        <motion.div
                            initial={{ y: '100%' }}
                            animate={{ y: 0 }}
                            exit={{ y: '100%' }}
                            transition={{ type: 'spring', damping: 30, stiffness: 300 }}
                            drag="y"
                            dragConstraints={{ top: 0, bottom: 0 }}
                            dragElastic={{ top: 0, bottom: 0.5 }}
                            onDragEnd={(_, info) => {
                                if (info.offset.y > 100 || info.velocity.y > 500) {
                                    handleClose();
                                }
                            }}
                            className="fixed left-0 right-0 bottom-0 z-50 md:hidden flex flex-col bg-[#0a0a0a] rounded-t-[32px] overflow-hidden touch-none border-t border-white/5 shadow-2xl max-h-[90vh]"
                        >
                            <div className="p-5 pb-8 flex flex-col gap-5 overflow-y-auto">
                                {/* Drag Handle */}
                                <div className="flex justify-center -mb-2 cursor-grab active:cursor-grabbing">
                                    <div className="w-12 h-1.5 bg-white/20 rounded-full" />
                                </div>

                                {/* Header */}
                                <div className="flex items-start justify-between mt-2">
                                    <div>
                                        <h2 className="text-xl font-bold text-white mb-1">
                                            Đánh giá phim
                                        </h2>
                                        {movieTitle && (
                                            <p className="text-zinc-400 text-xs truncate max-w-[240px]">
                                                {movieTitle}
                                            </p>
                                        )}
                                    </div>
                                    <button
                                        onClick={handleClose}
                                        className="p-1.5 text-zinc-400 hover:text-white rounded-full transition-all cursor-pointer"
                                    >
                                        <X className="w-5 h-5" />
                                    </button>
                                </div>

                                {/* Selected Reaction */}
                                <div className="flex items-center gap-4 p-4 bg-[#141414] rounded-2xl border border-white/5">
                                    <div className="relative">
                                        <div className="absolute inset-0 bg-amber-500/20 blur-xl rounded-full" />
                                        <img
                                            src={pendingReaction.icon}
                                            alt={pendingReaction.label}
                                            className="relative w-[60px] h-[60px] drop-shadow-xl"
                                        />
                                    </div>
                                    <div>
                                        <h3 className="text-xl font-bold text-white mb-1.5">
                                            {pendingReaction.label}
                                        </h3>
                                        <div className="flex items-center gap-2">
                                            <div className="flex gap-1">
                                                {[...Array(5)].map((_, i) => (
                                                    <div
                                                        key={i}
                                                        className={`w-2.5 h-2.5 rounded-full ${i < pendingReaction.score / 2 ? 'bg-[#ffc107] shadow-[0_0_6px_rgba(255,193,7,0.5)]' : 'bg-[#333]'}`}
                                                    />
                                                ))}
                                            </div>
                                            <span className="text-sm text-[#ffc107] font-bold">
                                                {pendingReaction.score}/10
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                {/* Review Input */}
                                <div className="flex flex-col">
                                    <label className="text-[14px] font-bold text-white mb-2.5">
                                        Chia sẻ cảm nhận của bạn
                                    </label>
                                    <div className="flex flex-col gap-2">
                                        <textarea
                                            value={reviewText}
                                            onChange={(e) => setReviewText(e.target.value)}
                                            placeholder="Bộ phim này khiến bạn cảm thấy như thế nào..."
                                            className="w-full h-[110px] px-4 py-3 bg-transparent border border-[#ffc107]/40 rounded-[12px] text-white placeholder-[#666] resize-none focus:outline-none focus:border-[#ffc107] focus:ring-1 focus:ring-[#ffc107] transition-all shadow-inner shadow-black/20 text-[14px]"
                                            maxLength={500}
                                        />
                                        <div className="flex justify-between items-center px-1">
                                            <span className="text-[12px] text-[#888]">
                                                Tùy chọn - bạn có thể bỏ qua
                                            </span>
                                            <span className={`text-[12px] font-medium ${reviewText.length > 400 ? 'text-amber-400' : 'text-[#888]'}`}>
                                                {reviewText.length}/500
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                {/* Actions */}
                                <div className="flex gap-2.5 mt-2">
                                    <button
                                        onClick={handleSkip}
                                        className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-transparent border border-white/10 hover:bg-white/5 text-white rounded-[12px] text-[14px] font-medium transition-all cursor-pointer outline-none"
                                    >
                                        <SkipForward className="w-4 h-4 text-white" />
                                        Bỏ qua
                                    </button>
                                    <button
                                        onClick={handleSubmitWithReview}
                                        className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-[12px] text-[14px] font-medium transition-all outline-none cursor-pointer ${reviewText.trim()
                                                ? 'bg-[#333333] hover:bg-[#444444] text-white'
                                                : 'bg-[#2a2a2a] text-[#888888] pointer-events-none'
                                            }`}
                                    >
                                        <Send className="w-4 h-4" />
                                        Gửi đánh giá
                                    </button>
                                </div>
                            </div>
                        </motion.div>
                    </>
                )}
            </AnimatePresence>
        </>
    );
}
