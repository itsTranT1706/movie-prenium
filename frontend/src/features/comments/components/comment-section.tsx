'use client';

import { useState, useEffect, useCallback } from 'react';
import { toast } from 'sonner';
import { MessageSquareText } from 'lucide-react';
import { useAuth, useRequireAuth } from '@/features/auth';
import { apiClient } from '@/shared/lib/api';
import type { Comment } from '@/features/comments';
import { CommentItem } from './comment-item';
import { CommentForm } from './comment-form';

interface CommentSectionProps {
    movieId: string;
}

/**
 * Reusable Comment Section Component
 * Uses optimistic updates for all actions (vote/reply/edit/delete)
 * to avoid full re-fetches and provide a smooth UX.
 */
export function CommentSection({ movieId }: CommentSectionProps) {
    const { user } = useAuth();
    const [comments, setComments] = useState<Comment[]>([]);
    const [commentCount, setCommentCount] = useState(0);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);

    // Fetch comments on mount
    useEffect(() => {
        fetchComments();
        fetchCommentCount();
    }, [movieId]);

    const fetchComments = async () => {
        try {
            setLoading(true);
            const result = await apiClient.getMovieComments(movieId);
            setComments(result);
        } catch (error) {
            console.error('Error fetching comments:', error);
            toast.error('Không thể tải bình luận');
        } finally {
            setLoading(false);
        }
    };

    const fetchCommentCount = async () => {
        try {
            const count = await apiClient.getCommentCount(movieId);
            setCommentCount(count);
        } catch (error) {
            console.error('Error fetching comment count:', error);
        }
    };

    // ─── Submit new comment (optimistic) ───
    const handleSubmitComment = async (content: string, isSpoiler: boolean, imageUrl?: string, type?: string) => {
        if (!user) {
            toast.error('Vui lòng đăng nhập để bình luận');
            return;
        }

        const optimisticComment: Comment = {
            id: `temp-${Date.now()}`,
            movieId,
            content,
            imageUrl: imageUrl || null,
            type: type || 'TEXT',
            isSpoiler,
            userId: user.id,
            parentId: null,
            user: {
                id: user.id,
                name: user.name || 'Bạn',
                avatar: user.avatar || null,
            },
            upvotes: 0,
            downvotes: 0,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            replies: [],
        };

        // Optimistic: add to top immediately
        setComments(prev => [optimisticComment, ...prev]);
        setCommentCount(prev => prev + 1);

        try {
            setSubmitting(true);
            const newComment = await apiClient.createComment({
                movieId,
                content,
                imageUrl,
                type,
                isSpoiler,
            });

            // Replace optimistic with real comment
            setComments(prev => prev.map(c =>
                c.id === optimisticComment.id ? newComment : c
            ));
            toast.success('Bình luận đã được đăng!');
        } catch (error: any) {
            // Rollback
            setComments(prev => prev.filter(c => c.id !== optimisticComment.id));
            setCommentCount(prev => prev - 1);
            console.error('Error submitting comment:', error);
            toast.error(error.message || 'Không thể đăng bình luận');
        } finally {
            setSubmitting(false);
        }
    };

    // ─── Delete comment (optimistic) ───
    const handleDeleteComment = useCallback(async (commentId: string) => {
        // Save for rollback
        const prevComments = comments;
        const prevCount = commentCount;

        // Optimistic: remove immediately
        setComments(prev => prev.filter(c => c.id !== commentId));
        setCommentCount(prev => Math.max(0, prev - 1));

        try {
            await apiClient.deleteComment(commentId);
            toast.success('Đã xóa bình luận');
        } catch (error: any) {
            // Rollback
            setComments(prevComments);
            setCommentCount(prevCount);
            toast.error(error.message || 'Không thể xóa bình luận');
        }
    }, [comments, commentCount]);

    // ─── Edit comment (optimistic) ───
    const handleEditComment = useCallback(async (commentId: string, content: string, isSpoiler: boolean) => {
        // Save for rollback
        const prevComments = comments;

        // Optimistic: update in place
        setComments(prev => prev.map(c =>
            c.id === commentId
                ? { ...c, content, isSpoiler, updatedAt: new Date().toISOString() }
                : c
        ));

        try {
            await apiClient.updateComment(commentId, { content, isSpoiler });
            toast.success('Đã cập nhật bình luận');
        } catch (error: any) {
            // Rollback
            setComments(prevComments);
            toast.error(error.message || 'Không thể cập nhật bình luận');
        }
    }, [comments]);

    // ─── Reply to comment (optimistic) ───
    const handleReplyComment = useCallback(async (parentId: string, content: string, isSpoiler: boolean, imageUrl?: string, type?: string) => {
        if (!user) return;

        const optimisticReply: Comment = {
            id: `temp-reply-${Date.now()}`,
            movieId,
            content,
            imageUrl: imageUrl || null,
            type: type || 'TEXT',
            isSpoiler,
            userId: user.id,
            parentId,
            user: {
                id: user.id,
                name: user.name || 'Bạn',
                avatar: user.avatar || null,
            },
            upvotes: 0,
            downvotes: 0,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
        };

        // Optimistic: add reply into parent's replies
        setComments(prev => prev.map(c =>
            c.id === parentId
                ? { ...c, replies: [...(c.replies || []), optimisticReply] }
                : c
        ));
        setCommentCount(prev => prev + 1);

        try {
            const newReply = await apiClient.createReply(parentId, { content, isSpoiler, imageUrl, type });
            // Replace optimistic reply with real one
            setComments(prev => prev.map(c =>
                c.id === parentId
                    ? {
                        ...c,
                        replies: (c.replies || []).map(r =>
                            r.id === optimisticReply.id ? newReply : r
                        )
                    }
                    : c
            ));
            toast.success('Đã trả lời bình luận');
        } catch (error: any) {
            // Rollback
            setComments(prev => prev.map(c =>
                c.id === parentId
                    ? { ...c, replies: (c.replies || []).filter(r => r.id !== optimisticReply.id) }
                    : c
            ));
            setCommentCount(prev => prev - 1);
            toast.error(error.message || 'Không thể trả lời');
        }
    }, [user, movieId]);

    return (
        <div>
            <div className="flex flex-col mb-8">
                <div className="flex items-baseline gap-3 mb-1">
                    <h2 className="text-2xl font-bold text-white tracking-tight">Cộng đồng thảo luận</h2>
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
                    submitting={submitting}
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
                    <div className="flex flex-col items-center justify-center py-20 text-center animate-in fade-in slide-in-from-bottom-4 duration-700">
                        <div className="w-20 h-20 bg-zinc-900/50 rounded-full flex items-center justify-center mb-6 border border-white/5">
                            <MessageSquareText className="w-10 h-10 text-zinc-700" />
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
