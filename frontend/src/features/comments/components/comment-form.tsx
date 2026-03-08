'use client';

import { useState } from 'react';
import { Send } from 'lucide-react';
import { useAuth, useRequireAuth } from '@/features/auth';
import { cn } from '@/shared/lib/utils';

interface CommentFormProps {
    onSubmit: (content: string, isSpoiler: boolean) => Promise<void>;
    submitting: boolean;
    placeholder?: string;
    buttonText?: string;
    onCancel?: () => void;
}

export function CommentForm({
    onSubmit,
    submitting,
    placeholder = 'Bộ phim này có để lại ấn tượng gì cho bạn không? Chia sẻ ngay cảm nhận của mình nhé...',
    buttonText = 'Đăng',
    onCancel,
}: CommentFormProps) {
    const { user } = useAuth();
    const requireAuth = useRequireAuth();
    const [content, setContent] = useState('');
    const [isSpoiler, setIsSpoiler] = useState(false);
    const [charCount, setCharCount] = useState(0);

    const MAX_LENGTH = 1000;

    const handleContentChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
        const text = e.target.value;
        if (text.length <= MAX_LENGTH) {
            setContent(text);
            setCharCount(text.length);
        }
    };

    const handleSubmit = async () => {
        requireAuth(
            async () => {
                const trimmedContent = content.trim();
                if (trimmedContent) {
                    await onSubmit(trimmedContent, isSpoiler);
                    setContent('');
                    setIsSpoiler(false);
                    setCharCount(0);
                }
            },
            'Vui lòng đăng nhập để bình luận'
        );
    };

    const handleTextareaClick = () => {
        if (!user) {
            requireAuth(
                () => { },
                'Vui lòng đăng nhập để bình luận'
            );
        }
    };

    const handleCancel = () => {
        setContent('');
        setIsSpoiler(false);
        setCharCount(0);
        if (onCancel) {
            onCancel();
        }
    };

    return (
        <div className="relative group">
            <div className={cn(
                "flex flex-col w-full bg-[#141414] border border-white/10 rounded-lg overflow-hidden transition-all duration-300",
                "focus-within:border-white/30 focus-within:shadow-[0_0_20px_rgba(255,255,255,0.05)]",
                submitting && "opacity-60 cursor-not-allowed"
            )}>
                <textarea
                    placeholder={placeholder}
                    value={content}
                    onChange={handleContentChange}
                    onClick={handleTextareaClick}
                    disabled={submitting}
                    className="w-full bg-transparent px-4 py-4 text-white text-base placeholder:text-zinc-600 focus:outline-none resize-none min-h-[120px]"
                />

                {user && (
                    <div className="flex items-center justify-between px-4 py-3 bg-black/40 border-t border-white/5">
                        <div className="flex items-center gap-6">
                            <div className="flex items-center gap-3">
                                <button
                                    type="button"
                                    role="switch"
                                    aria-checked={isSpoiler}
                                    onClick={() => setIsSpoiler(!isSpoiler)}
                                    disabled={submitting}
                                    className={cn(
                                        "relative inline-flex h-5 w-10 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent",
                                        "transition-colors duration-200 ease-in-out focus:outline-none",
                                        isSpoiler ? 'bg-white' : 'bg-zinc-700'
                                    )}
                                >
                                    <span
                                        aria-hidden="true"
                                        className={cn(
                                            "pointer-events-none inline-block h-4 w-4 transform rounded-full shadow ring-0 transition duration-200 ease-in-out",
                                            isSpoiler ? 'translate-x-5 bg-black' : 'translate-x-0 bg-white'
                                        )}
                                    />
                                </button>
                                <span
                                    className="text-xs font-medium text-zinc-400 cursor-pointer select-none hover:text-zinc-200 transition-colors"
                                    onClick={() => !submitting && setIsSpoiler(!isSpoiler)}
                                >
                                    Đánh dấu spoiler
                                </span>
                            </div>

                            <span className={cn(
                                "text-[10px] font-mono tracking-wider",
                                charCount > MAX_LENGTH * 0.9 ? 'text-red-500' : 'text-zinc-600'
                            )}>
                                {charCount}/{MAX_LENGTH}
                            </span>
                        </div>

                        <div className="flex gap-3">
                            {onCancel && (
                                <button
                                    onClick={handleCancel}
                                    disabled={submitting}
                                    className="px-4 py-1.5 text-zinc-400 text-sm font-medium hover:text-white transition-colors disabled:opacity-50"
                                >
                                    Hủy
                                </button>
                            )}
                            <button
                                onClick={handleSubmit}
                                disabled={!content.trim() || submitting}
                                className={cn(
                                    "flex items-center gap-2 px-6 py-1.5 bg-white text-black text-sm font-bold rounded transition-all",
                                    "hover:bg-zinc-200 active:scale-95 disabled:opacity-50 disabled:bg-zinc-800 disabled:text-zinc-500 disabled:scale-100",
                                    "shadow-[0_0_10px_rgba(255,255,255,0.1)]"
                                )}
                            >
                                <Send className="w-3.5 h-3.5" />
                                {submitting ? 'Đang gửi...' : buttonText}
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
