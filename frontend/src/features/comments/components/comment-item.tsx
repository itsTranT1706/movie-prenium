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
import { ArrowBigUp, ArrowBigDown, Reply, Pencil, Trash2, MoreHorizontal } from 'lucide-react';
import { cn } from '@/shared/lib/utils';
import { ZoomableImage } from '@/shared/components/zoomable-image';

interface CommentItemProps {
    comment: Comment;
    onDelete: (commentId: string) => Promise<void>;
    onEdit: (commentId: string, content: string, isSpoiler: boolean, imageUrl?: string) => Promise<void>;
    onReply: (parentId: string, content: string, isSpoiler: boolean, imageUrl?: string, type?: string, repliedToUserId?: string) => Promise<void>;
    isReply?: boolean;
    highlightedId?: string | null;
}

export function CommentItem({ comment, onDelete, onEdit, onReply, isReply = false, highlightedId }: CommentItemProps) {
    const { user } = useAuth();
    const [showReplyForm, setShowReplyForm] = useState(false);
    const [showReplies, setShowReplies] = useState(true);
    const [isEditing, setIsEditing] = useState(false);
    const [showSpoiler, setShowSpoiler] = useState(false);
    const [submitting, setSubmitting] = useState(false);

    // Optimistic UI state for votes
    const [optimisticUpvotes, setOptimisticUpvotes] = useState(comment.upvotes);
    const [optimisticDownvotes, setOptimisticDownvotes] = useState(comment.downvotes);
    const [userVote, setUserVote] = useState<'upvote' | 'downvote' | null>(null);

    const isOwner = user?.id === comment.userId;
    const hasReplies = comment.replies && comment.replies.length > 0;
    const isHighlighted = comment.id === highlightedId;

    // Sync optimistic state with prop changes
    useEffect(() => {
        setOptimisticUpvotes(comment.upvotes);
        setOptimisticDownvotes(comment.downvotes);
    }, [comment.upvotes, comment.downvotes]);

    // Load saved vote state from local storage for current user
    useEffect(() => {
        if (typeof window !== 'undefined' && user?.id) {
            const savedVote = localStorage.getItem(`movie_comment_vote_${user.id}_${comment.id}`) as 'upvote' | 'downvote' | null;
            if (savedVote === 'upvote' || savedVote === 'downvote') {
                setUserVote(savedVote);
            } else {
                setUserVote(null);
            }
        } else {
            setUserVote(null);
        }
    }, [comment.id, user?.id]);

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

        // Keep track of previous states for rollback
        const prevUpvotes = optimisticUpvotes;
        const prevDownvotes = optimisticDownvotes;
        const prevUserVote = userVote;

        // Determine next vote state and optimistic counts
        let nextUserVote: 'upvote' | 'downvote' | null = null;
        
        if (voteType === 'upvote') {
            if (userVote === 'upvote') {
                // Toggle off
                setOptimisticUpvotes(prev => Math.max(0, prev - 1));
                nextUserVote = null;
            } else if (userVote === 'downvote') {
                // Switch from downvote to upvote
                setOptimisticDownvotes(prev => Math.max(0, prev - 1));
                setOptimisticUpvotes(prev => prev + 1);
                nextUserVote = 'upvote';
            } else {
                // Fresh upvote
                setOptimisticUpvotes(prev => prev + 1);
                nextUserVote = 'upvote';
            }
        } else {
            if (userVote === 'downvote') {
                // Toggle off
                setOptimisticDownvotes(prev => Math.max(0, prev - 1));
                nextUserVote = null;
            } else if (userVote === 'upvote') {
                // Switch from upvote to downvote
                setOptimisticUpvotes(prev => Math.max(0, prev - 1));
                setOptimisticDownvotes(prev => prev + 1);
                nextUserVote = 'downvote';
            } else {
                // Fresh downvote
                setOptimisticDownvotes(prev => prev + 1);
                nextUserVote = 'downvote';
            }
        }

        // Apply state locally
        setUserVote(nextUserVote);
        if (typeof window !== 'undefined' && user?.id) {
            if (nextUserVote) {
                localStorage.setItem(`movie_comment_vote_${user.id}_${comment.id}`, nextUserVote);
            } else {
                localStorage.removeItem(`movie_comment_vote_${user.id}_${comment.id}`);
            }
        }

        try {
            const updatedComment = await apiClient.voteComment(comment.id, voteType);
            // Synchronize directly with actual backend data
            setOptimisticUpvotes(updatedComment.upvotes);
            setOptimisticDownvotes(updatedComment.downvotes);
        } catch (error: any) {
            // Rollback on error
            setOptimisticUpvotes(prevUpvotes);
            setOptimisticDownvotes(prevDownvotes);
            setUserVote(prevUserVote);
            if (typeof window !== 'undefined' && user?.id) {
                if (prevUserVote) {
                    localStorage.setItem(`movie_comment_vote_${user.id}_${comment.id}`, prevUserVote);
                } else {
                    localStorage.removeItem(`movie_comment_vote_${user.id}_${comment.id}`);
                }
            }
            toast.error(error.message || 'Không thể thực hiện bình chọn');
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
            // Nếu đây đã là một câu trả lời, dùng parentId của nó để giữ cấu trúc phẳng 2 cấp
            const targetParentId = comment.parentId || comment.id;
            await onReply(targetParentId, content, isSpoiler, imageUrl, type, comment.userId);
            setShowReplyForm(false);
        } finally {
            setSubmitting(false);
        }
    };

    const netScore = optimisticUpvotes - optimisticDownvotes;

    return (
        <div 
            id={`comment-${comment.id}`}
            className={cn(
                "py-3 relative group/item transition-all duration-700",
                isReply && "before:content-[''] before:absolute before:top-0 before:w-[24px] before:h-[28px] before:border-l-2 before:border-b-2 before:border-zinc-800 before:rounded-bl-[12px] group-hover/thread:before:border-zinc-500 group-hover/item:before:border-zinc-500 before:transition-colors before:duration-300",
                isReply && (isHighlighted ? "before:left-[-16px]" : "before:left-[-28px]"),
                isHighlighted && "bg-gradient-to-r from-indigo-500/[0.08] via-indigo-500/[0.03] to-transparent shadow-[offset_-10px_0_30px_-10px_rgba(99,102,241,0.2)] px-3 -mx-3 rounded-xl animate-highlight-pulse"
            )}
        >
            <style jsx>{`
                @keyframes highlight-pulse {
                    0% { opacity: 0.6; transform: scale(0.995); }
                    50% { opacity: 1; transform: scale(1); }
                    100% { opacity: 0.9; }
                }
                .animate-highlight-pulse {
                    animation: highlight-pulse 2s ease-in-out infinite alternate;
                }
            `}</style>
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
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                        <span className="text-white text-sm font-semibold">
                            {comment.user?.name || 'Người dùng'}
                        </span>
                        
                        {/* Reply Badge - Indigo Theme for high prominence */}
                        {comment.repliedTo && (
                            <div className="flex items-center gap-1.5 px-2 py-0.5 bg-indigo-500/10 rounded-full border border-indigo-500/20 shadow-[0_0_15px_rgba(99,102,241,0.1)]">
                                <span className="text-[10px] text-indigo-400 font-bold uppercase tracking-wider">Phản hồi</span>
                                <span className="text-[10px] text-white font-black tracking-tight">@{comment.repliedTo.name}</span>
                            </div>
                        )}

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
                                initialContent={comment.content}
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
                                {comment.content.split(/(@\w+)/g).map((part, i) => {
                                    if (part.startsWith('@')) {
                                        return (
                                            <span key={i} className="font-bold text-white bg-white/20 px-1.5 py-0.5 rounded-md shadow-[0_0_10px_rgba(255,255,255,0.1)]">
                                                {part}
                                            </span>
                                        );
                                    }
                                    return part;
                                })}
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
                                        <ArrowBigUp className={cn("w-6 h-6 stroke-[1.5]", userVote === 'upvote' && "fill-orange-500/20 text-orange-500")} />
                                    </button>
                                    <span className={cn(
                                        "text-sm font-bold tabular-nums min-w-[1.5rem] text-center mx-1",
                                        userVote === 'upvote' ? 'text-orange-500' : userVote === 'downvote' ? 'text-blue-500' : 'text-zinc-400'
                                    )}>
                                        {netScore}
                                    </span>
                                    <button
                                        onClick={() => handleVote('downvote')}
                                        disabled={isOwner}
                                        className="text-zinc-400 hover:text-blue-500 transition-colors disabled:opacity-50 disabled:cursor-not-allowed group/down"
                                        title="Downvote"
                                    >
                                        <ArrowBigDown className={cn("w-6 h-6 stroke-[1.5]", userVote === 'downvote' && "fill-blue-500/20 text-blue-500")} />
                                    </button>
                                </div>

                                {/* Reply button */}
                                {user && (
                                    <button
                                        onClick={() => setShowReplyForm(!showReplyForm)}
                                        className="flex items-center gap-1.5 px-3 py-1.5 text-zinc-400 hover:text-white transition-all hover:bg-white/5 rounded-full group/reply"
                                        title="Phản hồi"
                                    >
                                        <Reply className="w-4 h-4 transition-transform group-hover/reply:-translate-x-0.5" />
                                        <span className="text-xs font-semibold uppercase tracking-wider">Phản hồi</span>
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
                    {showReplyForm && (
                        <div className="mt-3">
                            <CommentForm
                                onSubmit={handleReply}
                                submitting={submitting}
                                initialContent={`@${comment.user?.name} `}
                                placeholder={`Phản hồi ${comment.user?.name}...`}
                                buttonText="Phản hồi"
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
                                highlightedId={highlightedId}
                            />
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
