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

    return (
        <div>
            <div className="flex flex-col mb-8">
                <div className="flex items-baseline gap-3 mb-1">
                    <h2 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2">
                        <CommentIcon size={36} strokeWidth={1} className="text-white" />
                        Cộng đồng thảo luận
                    </h2>
                    {commentCount > 0 && (
                        <span className="text-sm font-medium text-zinc-500">
                            {commentCount.toLocaleString()} bình luận
                        </span>
                    )}
                </div>
                <p className="text-zinc-500 text-sm">
                    Hãy cùng chia sẻ cảm xúc và góc nhìn của mình nhé!
                </p>
            </div>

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
                            <img src="/svg_comment.png" alt="No comments" className="w-40 h-auto opacity-100" />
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
        </div>
    );
}

export default CommentSection;
