import React, { useState, useEffect } from 'react';
import type { Comment } from '@/features/comments';
import { CommentItem } from './comment-item';
import { useSearchParams } from 'next/navigation';
import { CornerDownRight } from 'lucide-react';

interface ReplyListProps {
    replies: Comment[];
    onDelete: (id: string) => Promise<void>;
    onEdit: (id: string, content: string, isSpoiler: boolean, imageUrl?: string) => Promise<void>;
    onReply: (parentId: string, content: string, isSpoiler: boolean, imageUrl?: string, type?: string, repliedToUserId?: string) => Promise<void>;
    highlightedId?: string | null;
}

export function ReplyList({ replies, onDelete, onEdit, onReply, highlightedId }: ReplyListProps) {
    const searchParams = useSearchParams();
    const targetCommentId = searchParams.get('commentId');
    const [visibleCount, setVisibleCount] = useState(3);

    // Auto-expand if the target comment is in this list but hidden
    useEffect(() => {
        if (targetCommentId) {
            const index = replies.findIndex(r => r.id === targetCommentId);
            if (index !== -1 && index >= visibleCount) {
                // Expand to show the target comment
                setVisibleCount(index + 1);
            }
        }
    }, [targetCommentId, replies, visibleCount]);

    if (!replies || replies.length === 0) {
        return null;
    }

    const visibleReplies = replies.slice(0, visibleCount);
    const remainingCount = replies.length - visibleCount;

    const handleReply = async (parentId: string, content: string, isSpoiler: boolean, imageUrl?: string, type?: string, repliedToUserId?: string) => {
        await onReply(parentId, content, isSpoiler, imageUrl, type, repliedToUserId);
    };

    return (
        <div className="space-y-0 relative group/thread">
            {/* Trục xương sống canh giữa Avatar cha */}
            <div className={`absolute left-[-28px] top-0 ${remainingCount > 0 ? 'bottom-[25px]' : 'bottom-[15px]'} border-l-2 border-zinc-800 group-hover/thread:border-zinc-500 transition-colors duration-300`} />
            
            {visibleReplies.map((reply) => (
                <div key={reply.id} className="relative">
                    <CommentItem
                        comment={reply}
                        onDelete={onDelete}
                        onEdit={onEdit}
                        onReply={handleReply}
                        isReply={true}
                        highlightedId={highlightedId}
                    />
                </div>
            ))}

            {remainingCount > 0 && (
                <div className="relative py-2 mt-1">
                    {/* Nhánh rẽ cho nút Show More */}
                    <div className="absolute left-[-28px] top-0 w-[24px] h-[18px] border-l-2 border-b-2 border-zinc-800 rounded-bl-[12px] group-hover/thread:border-zinc-500 transition-colors duration-300" />
                    
                    <button
                        onClick={() => setVisibleCount(prev => prev + 5)}
                        className="flex items-center gap-2 text-[13px] font-semibold text-zinc-400 hover:text-white transition-colors"
                    >
                        <CornerDownRight className="w-4 h-4" />
                        Hiển thị thêm {remainingCount} phản hồi
                    </button>
                </div>
            )}
        </div>
    );
}
