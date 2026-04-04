'use client';

import type { Comment } from '@/features/comments';
import { CommentItem } from './comment-item';

interface ReplyListProps {
    replies: Comment[];
    onDelete: (commentId: string) => Promise<void>;
    onEdit: (commentId: string, content: string, isSpoiler: boolean, imageUrl?: string) => Promise<void>;
    onReply: (parentId: string, content: string, isSpoiler: boolean, imageUrl?: string, type?: string) => Promise<void>;
}

export function ReplyList({ replies, onDelete, onEdit, onReply }: ReplyListProps) {
    if (!replies || replies.length === 0) {
        return null;
    }

    return (
        <div className="space-y-0 border-l-2 border-white/10 pl-0">
            {replies.map((reply, index) => (
                <div key={reply.id}>
                    <CommentItem
                        comment={reply}
                        onDelete={onDelete}
                        onEdit={onEdit}
                        onReply={onReply}
                        isReply={true}
                    />
                    {index < replies.length - 1 && (
                        <div className="border-t border-white/5 ml-8" />
                    )}
                </div>
            ))}
        </div>
    );
}
