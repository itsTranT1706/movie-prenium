import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'next/navigation';
import { toast } from 'sonner';
import { useAuth } from '@/features/auth';
import { apiClient } from '@/shared/lib/api';
import type { Comment } from '@/features/comments';
import { CommentItem } from './comment-item';
import { CommentForm } from './comment-form';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { CommentIcon } from '@/shared/components/icons/phephim-icons';
import { TabSwitcher, type TabItem } from '@/shared/components/ui';
import { movieService } from '@/features/movies/api/movie.service';
import { MessageSquare, Star } from 'lucide-react';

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

interface CommentSectionProps {
    movieId: string;
}

/**
 * Reusable Comment Section Component
 * Uses TanStack Query with optimistic updates for all actions (vote/reply/edit/delete)
 * to avoid full re-fetches and provide a smooth UX.
 */
export function CommentSection({ movieId }: CommentSectionProps) {
    const { user } = useAuth();
    const searchParams = useSearchParams();
    const targetCommentId = searchParams.get('commentId');
    const queryClient = useQueryClient();

    const [highlightedId, setHighlightedId] = useState<string | null>(null);
    const [activeTab, setActiveTab] = useState<'comments' | 'reviews'>('comments');

    // Query to fetch comments
    const { data: comments = [], isLoading: loading } = useQuery<Comment[]>({
        queryKey: ['comments', movieId],
        queryFn: () => apiClient.getMovieComments(movieId),
        staleTime: 5000,
    });

    // Query to fetch comment count
    const { data: commentCount = 0 } = useQuery<number>({
        queryKey: ['commentCount', movieId],
        queryFn: () => apiClient.getCommentCount(movieId),
        staleTime: 5000,
    });

    const { data: reactionStats, isLoading: loadingStats } = useQuery({
        queryKey: ['reactionStats', movieId],
        queryFn: () => movieService.getReactionStats(movieId),
        staleTime: 5000,
    });
    const reviews = reactionStats?.success ? reactionStats.data?.reviews || [] : [];

    useEffect(() => {
        const handleSwitchTab = (e: Event) => {
            const customEvent = e as CustomEvent;
            if (customEvent.detail === 'reviews') {
                setActiveTab('reviews');
            }
        };
        window.addEventListener('switch-comment-tab', handleSwitchTab);
        return () => window.removeEventListener('switch-comment-tab', handleSwitchTab);
    }, []);

    // Handle deep linking / scroll to comment
    useEffect(() => {
        if (!loading && comments.length > 0 && targetCommentId) {
            // Wait for SplashIntro (2.6s) + rendering to complete
            const timer = setTimeout(() => {
                const element = document.getElementById(`comment-${targetCommentId}`);
                if (element) {
                    element.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    setHighlightedId(targetCommentId);
                    
                    // Clear highlight after 5 seconds
                    const clearTimer = setTimeout(() => setHighlightedId(null), 5000);
                    return () => clearTimeout(clearTimer);
                }
            }, 3000);
            return () => clearTimeout(timer);
        }
    }, [loading, comments, targetCommentId]);

    // Mutation: Submit new comment
    const submitCommentMutation = useMutation({
        mutationFn: async (vars: { content: string; isSpoiler: boolean; imageUrl?: string; type?: string }) => {
            return apiClient.createComment({
                movieId,
                content: vars.content,
                imageUrl: vars.imageUrl,
                type: vars.type,
                isSpoiler: vars.isSpoiler,
                movieSlug: movieId
            });
        },
        onMutate: async (newCommentVars) => {
            await queryClient.cancelQueries({ queryKey: ['comments', movieId] });
            await queryClient.cancelQueries({ queryKey: ['commentCount', movieId] });

            const previousComments = queryClient.getQueryData<Comment[]>(['comments', movieId]) || [];
            const previousCount = queryClient.getQueryData<number>(['commentCount', movieId]) || 0;

            const optimisticComment: Comment = {
                id: `temp-${Date.now()}`,
                movieId,
                content: newCommentVars.content,
                imageUrl: newCommentVars.imageUrl || null,
                type: newCommentVars.type || 'TEXT',
                isSpoiler: newCommentVars.isSpoiler,
                userId: user?.id || '',
                parentId: null,
                user: {
                    id: user?.id || '',
                    name: user?.name || 'Bạn',
                    avatar: user?.avatar || null,
                },
                upvotes: 0,
                downvotes: 0,
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
                replies: [],
            };

            queryClient.setQueryData(['comments', movieId], [optimisticComment, ...previousComments]);
            queryClient.setQueryData(['commentCount', movieId], previousCount + 1);

            return { previousComments, previousCount, optimisticCommentId: optimisticComment.id };
        },
        onError: (err, newCommentVars, context) => {
            if (context) {
                queryClient.setQueryData(['comments', movieId], context.previousComments);
                queryClient.setQueryData(['commentCount', movieId], context.previousCount);
            }
            toast.error('Không thể đăng bình luận');
        },
        onSuccess: (newCommentData, newCommentVars, context) => {
            if (context) {
                queryClient.setQueryData(['comments', movieId], (prev: Comment[] | undefined) => {
                    return (prev || []).map(c => c.id === context.optimisticCommentId ? newCommentData : c);
                });
            }
            toast.success('Bình luận đã được đăng!');
        },
        onSettled: () => {
            queryClient.invalidateQueries({ queryKey: ['comments', movieId] });
            queryClient.invalidateQueries({ queryKey: ['commentCount', movieId] });
        }
    });

    // Mutation: Delete comment
    const deleteCommentMutation = useMutation({
        mutationFn: (commentId: string) => apiClient.deleteComment(commentId),
        onMutate: async (commentId) => {
            await queryClient.cancelQueries({ queryKey: ['comments', movieId] });
            await queryClient.cancelQueries({ queryKey: ['commentCount', movieId] });

            const previousComments = queryClient.getQueryData<Comment[]>(['comments', movieId]) || [];
            const previousCount = queryClient.getQueryData<number>(['commentCount', movieId]) || 0;

            queryClient.setQueryData(['comments', movieId], (prev: Comment[] | undefined) => {
                return (prev || [])
                    .filter(c => c.id !== commentId)
                    .map(c => ({
                        ...c,
                        replies: c.replies?.filter(r => r.id !== commentId)
                    }));
            });
            queryClient.setQueryData(['commentCount', movieId], Math.max(0, previousCount - 1));

            return { previousComments, previousCount };
        },
        onError: (err, commentId, context) => {
            if (context) {
                queryClient.setQueryData(['comments', movieId], context.previousComments);
                queryClient.setQueryData(['commentCount', movieId], context.previousCount);
            }
            toast.error('Không thể xóa bình luận');
        },
        onSuccess: () => {
            toast.success('Đã xóa bình luận');
        },
        onSettled: () => {
            queryClient.invalidateQueries({ queryKey: ['comments', movieId] });
            queryClient.invalidateQueries({ queryKey: ['commentCount', movieId] });
        }
    });

    // Mutation: Edit comment
    const editCommentMutation = useMutation({
        mutationFn: (vars: { commentId: string; content: string; isSpoiler: boolean }) =>
            apiClient.updateComment(vars.commentId, { content: vars.content, isSpoiler: vars.isSpoiler }),
        onMutate: async (vars) => {
            await queryClient.cancelQueries({ queryKey: ['comments', movieId] });

            const previousComments = queryClient.getQueryData<Comment[]>(['comments', movieId]) || [];

            queryClient.setQueryData(['comments', movieId], (prev: Comment[] | undefined) => {
                return (prev || []).map(c => {
                    if (c.id === vars.commentId) {
                        return { ...c, content: vars.content, isSpoiler: vars.isSpoiler, updatedAt: new Date().toISOString() };
                    }
                    if (c.replies?.some(r => r.id === vars.commentId)) {
                        return {
                            ...c,
                            replies: c.replies.map(r => r.id === vars.commentId ? { ...r, content: vars.content, isSpoiler: vars.isSpoiler, updatedAt: new Date().toISOString() } : r)
                        };
                    }
                    return c;
                });
            });

            return { previousComments };
        },
        onError: (err, vars, context) => {
            if (context) {
                queryClient.setQueryData(['comments', movieId], context.previousComments);
            }
            toast.error('Không thể cập nhật bình luận');
        },
        onSuccess: () => {
            toast.success('Đã cập nhật bình luận');
        },
        onSettled: () => {
            queryClient.invalidateQueries({ queryKey: ['comments', movieId] });
        }
    });

    // Mutation: Reply comment
    const replyCommentMutation = useMutation({
        mutationFn: (vars: { parentId: string; content: string; isSpoiler: boolean; imageUrl?: string; type?: string; repliedToUserId?: string }) => {
            return apiClient.createReply(vars.parentId, {
                content: vars.content,
                isSpoiler: vars.isSpoiler,
                imageUrl: vars.imageUrl,
                type: vars.type,
                repliedToUserId: vars.repliedToUserId,
                movieSlug: movieId
            });
        },
        onMutate: async (vars) => {
            await queryClient.cancelQueries({ queryKey: ['comments', movieId] });
            await queryClient.cancelQueries({ queryKey: ['commentCount', movieId] });

            const previousComments = queryClient.getQueryData<Comment[]>(['comments', movieId]) || [];
            const previousCount = queryClient.getQueryData<number>(['commentCount', movieId]) || 0;

            const optimisticReply: Comment = {
                id: `temp-reply-${Date.now()}`,
                movieId,
                content: vars.content,
                imageUrl: vars.imageUrl || null,
                type: vars.type || 'TEXT',
                isSpoiler: vars.isSpoiler,
                userId: user?.id || '',
                parentId: vars.parentId,
                repliedToUserId: vars.repliedToUserId || null,
                user: {
                    id: user?.id || '',
                    name: user?.name || 'Bạn',
                    avatar: user?.avatar || null,
                },
                upvotes: 0,
                downvotes: 0,
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
            };

            queryClient.setQueryData(['comments', movieId], (prev: Comment[] | undefined) => {
                return (prev || []).map(c =>
                    c.id === vars.parentId
                        ? { ...c, replies: [...(c.replies || []), optimisticReply] }
                        : c
                );
            });
            queryClient.setQueryData(['commentCount', movieId], previousCount + 1);

            return { previousComments, previousCount, optimisticReplyId: optimisticReply.id, parentId: vars.parentId };
        },
        onError: (err, vars, context) => {
            if (context) {
                queryClient.setQueryData(['comments', movieId], context.previousComments);
                queryClient.setQueryData(['commentCount', movieId], context.previousCount);
            }
            toast.error('Không thể trả lời bình luận');
        },
        onSuccess: (newReplyData, vars, context) => {
            if (context) {
                queryClient.setQueryData(['comments', movieId], (prev: Comment[] | undefined) => {
                    return (prev || []).map(c =>
                        c.id === context.parentId
                            ? {
                                ...c,
                                replies: (c.replies || []).map(r =>
                                    r.id === context.optimisticReplyId ? newReplyData : r
                                )
                            }
                            : c
                    );
                });
            }
            toast.success('Đã trả lời bình luận');
        },
        onSettled: () => {
            queryClient.invalidateQueries({ queryKey: ['comments', movieId] });
            queryClient.invalidateQueries({ queryKey: ['commentCount', movieId] });
        }
    });

    const handleSubmitComment = async (content: string, isSpoiler: boolean, imageUrl?: string, type?: string) => {
        if (!user) {
            toast.error('Vui lòng đăng nhập để bình luận');
            return;
        }
        submitCommentMutation.mutate({ content, isSpoiler, imageUrl, type });
    };

    const handleDeleteComment = useCallback(async (commentId: string) => {
        deleteCommentMutation.mutate(commentId);
    }, []);

    const handleEditComment = useCallback(async (commentId: string, content: string, isSpoiler: boolean) => {
        editCommentMutation.mutate({ commentId, content, isSpoiler });
    }, []);

    const handleReplyComment = useCallback(async (parentId: string, content: string, isSpoiler: boolean, imageUrl?: string, type?: string, repliedToUserId?: string) => {
        if (!user) return;
        replyCommentMutation.mutate({ parentId, content, isSpoiler, imageUrl, type, repliedToUserId });
    }, [user]);

    const tabs = [
        { value: 'comments', label: 'Bình luận', icon: <MessageSquare className="w-4 h-4" /> },
        { value: 'reviews', label: 'Đánh giá', icon: <Star className="w-4 h-4" /> },
    ] satisfies TabItem<'comments' | 'reviews'>[];

    return (
        <div>
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
                <div className="flex flex-col">
                    <div className="flex items-baseline gap-3 mb-1">
                        <h2 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2">
                            <CommentIcon size={36} strokeWidth={1} className="text-white" />
                            Cộng đồng thảo luận
                        </h2>
                        {activeTab === 'comments' && commentCount > 0 && (
                            <span className="text-sm font-medium text-zinc-500">
                                {commentCount.toLocaleString()} bình luận
                            </span>
                        )}
                        {activeTab === 'reviews' && reviews.length > 0 && (
                            <span className="text-sm font-medium text-zinc-500">
                                {reviews.length.toLocaleString()} đánh giá
                            </span>
                        )}
                    </div>
                    <p className="text-zinc-500 text-sm">
                        {activeTab === 'comments' 
                            ? 'Hãy cùng chia sẻ cảm xúc và góc nhìn của mình nhé!' 
                            : 'Cùng xem mọi người đánh giá thế nào về bộ phim này nhé!'}
                    </p>
                </div>
                
                <TabSwitcher tabs={tabs} value={activeTab} onChange={setActiveTab} />
            </div>

            {activeTab === 'comments' ? (
                <>
                    {/* Comment Input */}
                    <div className="mb-6">
                        <CommentForm
                            onSubmit={handleSubmitComment}
                            submitting={submitCommentMutation.isPending}
                            placeholder="Chia sẻ ngay cảm nhận của mình nhé..."
                        />
                    </div>

                    {/* Comments List */}
                    <div className="space-y-0">
                        {loading ? (
                            <div className="text-center py-8">
                                <div className="inline-block w-6 h-6 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                            </div>
                        ) : comments.length === 0 ? (
                            <div className="flex flex-col items-center justify-center py-6 text-center animate-in fade-in slide-in-from-bottom-4 duration-700">
                                <div className="mb-2">
                                    <img src="/svg_comment.webp" alt="No comments" className="w-40 h-auto opacity-100" />
                                </div>
                                <h3 className="text-xl font-bold text-zinc-200 mb-2 tracking-tight">
                                    Chưa có bình luận nào
                                </h3>
                                <p className="text-zinc-500 text-sm max-w-xs leading-relaxed">
                                    Hãy là người đầu tiên chia sẻ cảm nhận của mình về bộ phim này nhé!
                                </p>
                            </div>
                        ) : (
                            comments.map((comment, index) => (
                                <div key={comment.id}>
                                    <CommentItem
                                        comment={comment}
                                        onDelete={handleDeleteComment}
                                        onEdit={handleEditComment}
                                        onReply={handleReplyComment}
                                        highlightedId={highlightedId}
                                    />
                                    {index < comments.length - 1 && (
                                        <div className="border-t border-white/5" />
                                    )}
                                </div>
                            ))
                        )}
                    </div>
                </>
            ) : (
                // Reviews Tab
                <div className="space-y-4 animate-in fade-in duration-300">
                    {loadingStats ? (
                        <div className="text-center py-8">
                            <div className="inline-block w-6 h-6 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                        </div>
                    ) : reviews.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-6 text-center animate-in fade-in slide-in-from-bottom-4 duration-700">
                            <div className="mb-2">
                                <img src="/review-section.webp" alt="No reviews" className="w-40 h-auto opacity-100" />
                            </div>
                            <h3 className="text-xl font-bold text-zinc-200 mb-2 tracking-tight">
                                Chưa có đánh giá nào
                            </h3>
                            <p className="text-zinc-500 text-sm max-w-xs leading-relaxed">
                                Hãy gửi Reaction của bạn ở trên để đóng góp đánh giá đầu tiên nhé!
                            </p>
                        </div>
                    ) : (
                        <div className="space-y-5">
                            {reviews.map((review, index) => (
                                <div key={review.id} className="flex gap-3.5 items-start animate-in fade-in slide-in-from-bottom-2 duration-300" style={{ animationDelay: `${index * 50}ms` }}>
                                    {/* Cột 1: Avatar */}
                                    <div className="flex-shrink-0 mt-0.5">
                                        {review.userAvatar ? (
                                            <img src={review.userAvatar} alt={review.userName} className="w-10 h-10 rounded-full object-cover ring-2 ring-white/10" />
                                        ) : (
                                            <div className="w-10 h-10 rounded-full bg-zinc-800 flex items-center justify-center text-sm font-bold text-white uppercase ring-2 ring-white/10">
                                                {review.userName?.[0] || '?'}
                                            </div>
                                        )}
                                    </div>

                                    {/* Cột 2: Content (Tên ở ngoài, Hộp thoại chỉ bao bọc nội dung) */}
                                    <div className="flex-grow min-w-0 flex flex-col items-start gap-1">
                                        {/* Hàng 1: User info & Reaction badge (Ở NGOÀI HỘP) */}
                                        <div className="flex items-center gap-2 flex-wrap w-full">
                                            <span className="text-sm font-bold text-white">{review.userName}</span>
                                            {REACTIONS.find(r => r.id === review.reaction) && (
                                                <div className="flex items-center gap-1.5 bg-white/5 px-2.5 py-0.5 rounded-full border border-white/10">
                                                    <img
                                                        src={REACTIONS.find(r => r.id === review.reaction)?.icon}
                                                        alt="Reaction"
                                                        className="w-3.5 h-3.5 object-contain"
                                                    />
                                                    <span className="text-xs text-white/80 font-semibold">
                                                        {REACTIONS.find(r => r.id === review.reaction)?.label}
                                                    </span>
                                                </div>
                                            )}
                                            <span className="text-xs text-zinc-500 ml-auto font-medium">
                                                {new Date(review.createdAt).toLocaleDateString()}
                                            </span>
                                        </div>

                                        {/* Hàng 2: Hộp lời thoại (Speech Bubble) CHỈ bao bọc text */}
                                        <div className="relative bg-[#16171a] border border-white/10 px-4 py-3 rounded-2xl rounded-tl-none shadow-md mt-1 max-w-full">
                                            {/* Review text */}
                                            <p className="text-[14.5px] text-zinc-200 font-normal leading-relaxed italic">
                                                "{review.review}"
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}

export default CommentSection;
