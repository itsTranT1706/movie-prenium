'use client';

import { useState, useEffect } from 'react';
import { toast } from 'sonner';
import { useAuth } from '@/features/auth';
import { apiClient } from '@/shared/lib/api';
import type { Comment } from '@/features/comments';
import { CommentForm } from './comment-form';
import { ReplyList } from './reply-list';
import { formatDistanceToNow } from 'date-fns';
import { vi } from 'date-fns/locale';
import { ArrowBigUp, ArrowBigDown, MessageSquare, Pencil, Trash2, MoreHorizontal } from 'lucide-react';
import { cn } from '@/shared/lib/utils';
import { ZoomableImage } from '@/shared/components/zoomable-image';

interface CommentItemProps {
    comment: Comment;
    onDelete: (commentId: string) => Promise<void>;
    onEdit: (commentId: string, content: string, isSpoiler: boolean, imageUrl?: string) => Promise<void>;
    onReply: (parentId: string, content: string, isSpoiler: boolean, imageUrl?: string, type?: string) => Promise<void>;
    isReply?: boolean;
}

export function CommentItem({ comment, onDelete, onEdit, onReply, isReply = false }: CommentItemProps) {
    const { user } = useAuth();
    const [showReplyForm, setShowReplyForm] = useState(false);
    const [showReplies, setShowReplies] = useState(true);
    const [isEditing, setIsEditing] = useState(false);
    const [showSpoiler, setShowSpoiler] = useState(false);
    const [submitting, setSubmitting] = useState(false);

    // Optimistic UI state for votes
    const [optimisticUpvotes, setOptimisticUpvotes] = useState(comment.upvotes);
    const [optimisticDownvotes, setOptimisticDownvotes] = useState(comment.downvotes);

    const isOwner = user?.id === comment.userId;
    const hasReplies = comment.replies && comment.replies.length > 0;

    // Sync optimistic state with prop changes
    useEffect(() => {
        setOptimisticUpvotes(comment.upvotes);
        setOptimisticDownvotes(comment.downvotes);
    }, [comment.upvotes, comment.downvotes]);

    const formatTime = (dateString: string) => {
        try {
            return formatDistanceToNow(new Date(dateString), {
                addSuffix: true,
                locale: vi,
            });
        } catch {
            return 'vừa xong';
        }
    };

    const handleVote = async (voteType: 'upvote' | 'downvote') => {
        if (!user) {
            toast.error('Vui lòng đăng nhập để vote');
            return;
        }

        if (isOwner) {
            toast.error('Bạn không thể vote bình luận của chính mình');
            return;
        }

        // Optimistic update
        const prevUpvotes = optimisticUpvotes;
        const prevDownvotes = optimisticDownvotes;

        if (voteType === 'upvote') {
            setOptimisticUpvotes(prev => prev + 1);
        } else {
            setOptimisticDownvotes(prev => prev + 1);
        }

        try {
            await apiClient.voteComment(comment.id, voteType);
            // Vote is self-contained — no need to re-fetch anything
        } catch (error: any) {
            // Rollback
            setOptimisticUpvotes(prevUpvotes);
            setOptimisticDownvotes(prevDownvotes);
            toast.error(error.message || 'Không thể vote');
        }
    };

    const handleDelete = async () => {
        if (!confirm('Bạn có chắc muốn xóa bình luận này?')) return;
        await onDelete(comment.id);
    };

    const handleEdit = async (content: string, isSpoiler: boolean, imageUrl?: string) => {
        setSubmitting(true);
        try {
            await onEdit(comment.id, content, isSpoiler, imageUrl);
            setIsEditing(false);
        } finally {
            setSubmitting(false);
        }
    };

    const handleReply = async (content: string, isSpoiler: boolean, imageUrl?: string, type?: string) => {
        setSubmitting(true);
        try {
            await onReply(comment.id, content, isSpoiler, imageUrl, type);
            setShowReplyForm(false);
        } finally {
            setSubmitting(false);
        }
    };

    const netScore = optimisticUpvotes - optimisticDownvotes;

    return (
        <div className={`py-3 ${isReply ? 'ml-8' : ''}`}>
            <div className="flex gap-3">
                {/* Avatar */}
                <div className="flex-shrink-0">
                    {comment.user?.avatar ? (
                        <img
                            src={comment.user.avatar}
                            alt={comment.user.name || 'User'}
                            className="w-8 h-8 rounded-full object-cover"
                        />
                    ) : (
                        <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-white text-xs font-semibold">
                            {comment.user?.name?.[0]?.toUpperCase() || 'U'}
                        </div>
                    )}
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                    {/* Header */}
                    <div className="flex items-center gap-2 mb-1">
                        <span className="text-white text-sm font-semibold">
                            {comment.user?.name || 'Người dùng'}
                        </span>
                        <span className="text-gray-500 text-xs">
                            {formatTime(comment.createdAt)}
                        </span>
                        {comment.isSpoiler && (
                            <span className="text-[10px] font-bold tracking-widest px-2 py-0.5 bg-white/10 text-white/90 rounded-sm border border-white/5 uppercase">
                                Spoiler
                            </span>
                        )}
                    </div>

                    {/* Comment Content */}
                    {isEditing ? (
                        <div className="mt-2">
                            <CommentForm
                                onSubmit={handleEdit}
                                submitting={submitting}
                                placeholder="Chỉnh sửa bình luận..."
                                buttonText="Lưu"
                                onCancel={() => setIsEditing(false)}
                            />
                        </div>
                    ) : (
                        <div
                            className={cn(
                                "mt-1 relative group transition-all duration-300",
                                comment.isSpoiler && !showSpoiler && "cursor-pointer"
                            )}
                            onClick={() => comment.isSpoiler && !showSpoiler && setShowSpoiler(true)}
                        >
                            <p
                                className={cn(
                                    "text-gray-300 text-sm leading-relaxed whitespace-pre-wrap transition-all duration-500",
                                    comment.isSpoiler && !showSpoiler && "blur-[6px] select-none opacity-40 grayscale"
                                )}
                            >
                                {comment.content}
                            </p>

                            {comment.imageUrl && (
                                <ZoomableImage 
                                    src={comment.imageUrl} 
                                    alt="Comment attachment" 
                                    containerClassName="mt-3"
                                    isSpoiler={comment.isSpoiler}
                                    showSpoiler={showSpoiler}
                                    onSpoilerClick={() => setShowSpoiler(true)}
                                    disabled={comment.type === 'GIF'}
                                    maxHeight="420px"
                                />
                            )}
                        </div>
                    )}

                    {/* Actions */}
                    {!isEditing && (
                        <div className="flex items-center gap-4 mt-2">

                            {/* Vote buttons & Actions */}
                            <div className="flex items-center gap-4">
                                <div className="flex items-center gap-1 bg-white/5 rounded-full p-1 pl-2 pr-1">
                                    <button
                                        onClick={() => handleVote('upvote')}
                                        disabled={isOwner}
                                        className="text-zinc-400 hover:text-orange-500 transition-colors disabled:opacity-50 disabled:cursor-not-allowed group/up"
                                        title="Upvote"
                                    >
                                        <ArrowBigUp className={cn("w-6 h-6 stroke-[1.5]", netScore > 0 && "fill-orange-500/20 text-orange-500")} />
                                    </button>
                                    <span className={cn(
                                        "text-sm font-bold tabular-nums min-w-[1.5rem] text-center mx-1",
                                        netScore > 0 ? 'text-orange-500' : netScore < 0 ? 'text-blue-500' : 'text-zinc-400'
                                    )}>
                                        {netScore}
                                    </span>
                                    <button
                                        onClick={() => handleVote('downvote')}
                                        disabled={isOwner}
                                        className="text-zinc-400 hover:text-blue-500 transition-colors disabled:opacity-50 disabled:cursor-not-allowed group/down"
                                        title="Downvote"
                                    >
                                        <ArrowBigDown className={cn("w-6 h-6 stroke-[1.5]", netScore < 0 && "fill-blue-500/20 text-blue-500")} />
                                    </button>
                                </div>

                                {/* Reply button */}
                                {!isReply && user && (
                                    <button
                                        onClick={() => setShowReplyForm(!showReplyForm)}
                                        className="p-1.5 text-zinc-400 hover:text-white transition-colors hover:bg-white/10 rounded-full"
                                        title="Trả lời"
                                    >
                                        <MessageSquare className="w-5 h-5 stroke-[1.5]" />
                                    </button>
                                )}

                                {/* 3-dot menu for Edit/Delete (owner only) */}
                                {isOwner && (
                                    <div className="relative">
                                        <button
                                            onClick={() => {
                                                const menu = document.getElementById(`menu-${comment.id}`);
                                                if (menu) menu.classList.toggle('hidden');
                                            }}
                                            className="p-1.5 text-zinc-400 hover:text-white transition-colors hover:bg-white/10 rounded-full"
                                            title="Tùy chọn"
                                        >
                                            <MoreHorizontal className="w-5 h-5" />
                                        </button>
                                        <div
                                            id={`menu-${comment.id}`}
                                            className="hidden absolute right-0 top-full mt-1 bg-zinc-800 border border-zinc-700 rounded-lg shadow-xl py-1 z-20 min-w-[120px]"
                                        >
                                            <button
                                                onClick={() => {
                                                    setIsEditing(true);
                                                    const menu = document.getElementById(`menu-${comment.id}`);
                                                    if (menu) menu.classList.add('hidden');
                                                }}
                                                className="w-full px-3 py-2 text-left text-sm text-zinc-300 hover:bg-white/10 flex items-center gap-2"
                                            >
                                                <Pencil className="w-4 h-4" />
                                                Chỉnh sửa
                                            </button>
                                            <button
                                                onClick={() => {
                                                    const menu = document.getElementById(`menu-${comment.id}`);
                                                    if (menu) menu.classList.add('hidden');
                                                    handleDelete();
                                                }}
                                                className="w-full px-3 py-2 text-left text-sm text-zinc-400 hover:text-white hover:bg-white/5 flex items-center gap-2 transition-colors"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                                Xóa bình luận
                                            </button>
                                        </div>
                                    </div>
                                )}

                                {/* Toggle replies */}
                                {!isReply && hasReplies && (
                                    <button
                                        onClick={() => setShowReplies(!showReplies)}
                                        className="ml-auto text-xs font-medium text-zinc-500 hover:text-zinc-300 transition-colors"
                                    >
                                        {showReplies ? 'Ẩn' : `Xem ${comment.replies!.length} phản hồi`}
                                    </button>
                                )}
                            </div>
                        </div>
                    )}

                    {/* Reply Form */}
                    {showReplyForm && !isReply && (
                        <div className="mt-3">
                            <CommentForm
                                onSubmit={handleReply}
                                submitting={submitting}
                                placeholder="Viết phản hồi..."
                                buttonText="Trả lời"
                                onCancel={() => setShowReplyForm(false)}
                            />
                        </div>
                    )}

                    {/* Replies List */}
                    {!isReply && hasReplies && showReplies && (
                        <div className="mt-3">
                            <ReplyList
                                replies={comment.replies!}
                                onDelete={onDelete}
                                onEdit={onEdit}
                                onReply={onReply}
                            />
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
