'use client';

import { useState, useRef, useCallback, useEffect } from 'react';
import { Send, Image as ImageIcon, X, Loader2, Plus, StickyNote } from 'lucide-react';
import { useAuth, useRequireAuth } from '@/features/auth';
import { cn } from '@/shared/lib/utils';
import apiClient from '@/shared/lib/api/client';
import { toast } from 'sonner';
import { motion, AnimatePresence } from 'framer-motion';
import { GiphyPicker } from '@/shared/components/giphy-picker';

interface CommentFormProps {
    onSubmit: (content: string, isSpoiler: boolean, imageUrl?: string, type?: string) => Promise<void>;
    submitting: boolean;
    placeholder?: string;
    buttonText?: string;
    onCancel?: () => void;
    initialContent?: string;
}

export function CommentForm({
    onSubmit,
    submitting,
    placeholder = 'Bộ phim này có để lại ấn tượng gì cho bạn không? Chia sẻ ngay cảm nhận của mình nhé...',
    buttonText = 'Đăng',
    onCancel,
    initialContent = '',
}: CommentFormProps) {
    const { user } = useAuth();
    const requireAuth = useRequireAuth();
    
    // States
    const [content, setContent] = useState(initialContent);
    const [isSpoiler, setIsSpoiler] = useState(false);
    const [charCount, setCharCount] = useState(initialContent.length);
    const [imageFile, setImageFile] = useState<File | null>(null);
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);
    const [isUploadingImage, setIsUploadingImage] = useState(false);
    const [mounted, setMounted] = useState(false);
    
    const [showPlusMenu, setShowPlusMenu] = useState(false);
    const [showGiphy, setShowGiphy] = useState(false);
    const [commentType, setCommentType] = useState<'TEXT' | 'IMAGE'>('TEXT');
    
    const fileInputRef = useRef<HTMLInputElement>(null);
    const MAX_LENGTH = 1000;

    // Fix hydration mismatch for client-only features
    useEffect(() => {
        setMounted(true);
    }, []);

    // Cleanup preview URL to prevent memory leaks
    useEffect(() => {
        return () => {
            if (previewUrl) {
                URL.revokeObjectURL(previewUrl);
            }
        };
    }, [previewUrl]);

    const handleContentChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
        const text = e.target.value;
        if (text.length <= MAX_LENGTH) {
            setContent(text);
            setCharCount(text.length);
        }
    };

    const handleImageSelect = useCallback((file: File) => {
        if (!file.type.startsWith('image/')) {
            toast.error('Vui lòng chọn tệp hình ảnh/GIF hợp lệ');
            return;
        }

        if (file.size > 10 * 1024 * 1024) {
            toast.error('Dung lượng tệp không được vượt quá 10MB');
            return;
        }

        // Create local preview instantly
        const localUrl = URL.createObjectURL(file);
        
        // Revoke old URL if exists
        if (previewUrl) URL.revokeObjectURL(previewUrl);
        
        setPreviewUrl(localUrl);
        setImageFile(file);
        setCommentType('IMAGE');
    }, [previewUrl]);

    const handleGifSelect = (gif: any) => {
        const url = gif.images.fixed_height.url;
        setPreviewUrl(url);
        setCommentType('GIF' as any); // Use GIF type for Giphy
        setShowGiphy(false);
    };

    const handlePaste = useCallback((e: React.ClipboardEvent) => {
        const items = e.clipboardData.items;
        for (let i = 0; i < items.length; i++) {
            if (items[i].type.indexOf('image') !== -1) {
                const file = items[i].getAsFile();
                if (file) {
                    handleImageSelect(file);
                }
            }
        }
    }, [handleImageSelect]);

    const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            handleImageSelect(file);
        }
        // Reset input value so same file can be selected again
        if (fileInputRef.current) fileInputRef.current.value = '';
    };

    const removeImage = () => {
        if (previewUrl && !previewUrl.startsWith('http')) {
            URL.revokeObjectURL(previewUrl);
        }
        setPreviewUrl(null);
        setImageFile(null);
        setCommentType('TEXT');
    };

    const handleSubmit = async () => {
        requireAuth(
            async () => {
                const trimmedContent = content.trim();
                // Special case for image-only comments: they still need some text in the current logic?
                // Actually, let's allow it but maybe with a default "Gửi một ảnh" if content is empty 
                // in the service level or just keep it as is.
                
                if (!trimmedContent) {
                    if (previewUrl) {
                        toast.error('Bạn ơi, hãy nhập thêm vài lời chia sẻ trước khi gửi ảnh/GIF nhé!');
                    } else {
                        toast.error('Vui lòng nhập nội dung bình luận');
                    }
                    return;
                }

                let finalImageUrl: string | undefined = previewUrl?.startsWith('http') ? previewUrl : undefined;

                try {
                    // Step 1: Upload image if exists and not already a URL ( Deferred Upload)
                    if (imageFile) {
                        setIsUploadingImage(true);
                        const result = await apiClient.uploadImage(imageFile, 'comments');
                        if (result.success && result.data?.url) {
                            finalImageUrl = result.data.url;
                        } else {
                            toast.error('Không thể tải ảnh lên. Vui lòng thử lại.');
                            setIsUploadingImage(false);
                            return;
                        }
                    }

                    // Step 2: Submit comment
                    await onSubmit(trimmedContent || ' ', isSpoiler, finalImageUrl, commentType);
                    
                    // Reset form
                    setContent('');
                    setIsSpoiler(false);
                    setCharCount(0);
                    removeImage();
                } catch (error) {
                    console.error('Submit error:', error);
                    toast.error('Lỗi khi gửi bình luận');
                } finally {
                    setIsUploadingImage(false);
                }
            },
            'Vui lòng đăng nhập để bình luận'
        );
    };

    const handleTextareaClick = () => {
        if (!user) {
            requireAuth(() => { }, 'Vui lòng đăng nhập để bình luận');
        }
    };

    const handleCancel = () => {
        setContent('');
        setIsSpoiler(false);
        setCharCount(0);
        removeImage();
        if (onCancel) {
            onCancel();
        }
    };

    // Show simplified version or nothing during hydration
    if (!mounted) {
        return (
            <div className="w-full bg-[#141414] border border-white/10 rounded-lg min-h-[120px] animate-pulse" />
        );
    }

    const isProcessing = submitting || isUploadingImage;

    return (
        <div className="relative group">
            {/* Giphy Picker Popover */}
            <AnimatePresence>
                {showGiphy && (
                    <div className="absolute bottom-full left-0 mb-4 z-[60]">
                        <GiphyPicker onSelect={handleGifSelect} onClose={() => setShowGiphy(false)} width={350} />
                    </div>
                )}
            </AnimatePresence>

            <div className={cn(
                "flex flex-col w-full bg-[#141414] border border-white/10 rounded-lg overflow-hidden transition-all duration-300",
                "focus-within:border-white/30 focus-within:shadow-[0_0_20px_rgba(255,255,255,0.05)]",
                isProcessing && "opacity-60 cursor-not-allowed"
            )}>
                <textarea
                    placeholder={placeholder}
                    value={content}
                    onChange={handleContentChange}
                    onPaste={handlePaste}
                    onClick={handleTextareaClick}
                    disabled={isProcessing}
                    className="w-full bg-transparent px-4 py-4 text-white text-base placeholder:text-zinc-600 focus:outline-none resize-none min-h-[120px]"
                />

                {/* Preview Image/GIF */}
                {previewUrl && (
                    <div className="px-4 pb-4">
                        <div className="relative inline-block group/preview">
                            <img 
                                src={previewUrl} 
                                alt="Comment preview" 
                                className="max-h-[200px] rounded-lg border border-white/5 object-contain shadow-2xl"
                            />
                            <button
                                onClick={removeImage}
                                disabled={isProcessing}
                                className="absolute -top-2 -right-2 p-1.5 bg-zinc-900/90 border border-white/10 hover:bg-white/10 text-white rounded-full shadow-2xl transition-all duration-300 hover:scale-110 active:scale-95 disabled:opacity-50"
                            >
                                <X className="w-3.5 h-3.5" />
                            </button>
                        </div>
                    </div>
                )}

                {user && (
                    <div className="flex items-center justify-between px-4 py-3 bg-black/20 border-t border-white/5">
                        <div className="flex items-center gap-6">
                            <div className="flex items-center gap-4">
                                {/* Plus Menu Component */}
                                <div className="relative flex items-center">
                                    <button
                                        type="button"
                                        onClick={() => setShowPlusMenu(!showPlusMenu)}
                                        disabled={isProcessing}
                                        className={cn(
                                            "p-2 -m-2 transition-all duration-300",
                                            showPlusMenu ? 'text-white' : 'text-zinc-500 hover:text-white'
                                        )}
                                    >
                                        <motion.div animate={{ rotate: showPlusMenu ? 45 : 0 }}>
                                            <Plus className="w-5 h-5" />
                                        </motion.div>
                                    </button>

                                    <AnimatePresence>
                                        {showPlusMenu && (
                                            <>
                                                <div className="fixed inset-0 z-40" onClick={() => setShowPlusMenu(false)} />
                                                <motion.div
                                                    initial={{ opacity: 0, y: 10, scale: 0.98 }}
                                                    animate={{ opacity: 1, y: 0, scale: 1 }}
                                                    exit={{ opacity: 0, y: 10, scale: 0.98 }}
                                                    className="absolute bottom-full left-0 mb-4 w-52 bg-zinc-900/95 backdrop-blur-2xl border border-white/10 rounded-xl shadow-[0_20px_50px_rgba(0,0,0,0.5)] overflow-hidden z-50 p-1"
                                                >
                                                    <button
                                                        onClick={() => {
                                                            fileInputRef.current?.click();
                                                            setShowPlusMenu(false);
                                                        }}
                                                        className="w-full flex items-center gap-3 p-2.5 text-[13px] font-medium text-zinc-400 hover:text-white hover:bg-white/5 rounded-lg transition-all duration-200 group"
                                                    >
                                                        <ImageIcon className="h-4 w-4 text-zinc-400 group-hover:text-white transition-colors" />
                                                        <span className="uppercase tracking-wider">Thêm hình ảnh</span>
                                                    </button>
                                                    <button
                                                        onClick={() => {
                                                            setShowGiphy(true);
                                                            setShowPlusMenu(false);
                                                        }}
                                                        className="w-full flex items-center gap-3 p-2.5 text-[13px] font-medium text-zinc-400 hover:text-white hover:bg-white/5 rounded-lg transition-all duration-200 group"
                                                    >
                                                        <StickyNote className="h-4 w-4 text-zinc-400 group-hover:text-white transition-colors" />
                                                        <span className="uppercase tracking-wider">Tìm kiếm GIF</span>
                                                    </button>
                                                </motion.div>
                                            </>
                                        )}
                                    </AnimatePresence>
                                </div>

                                <input 
                                    ref={fileInputRef}
                                    type="file" 
                                    accept="image/*" 
                                    className="hidden" 
                                    onChange={handleFileSelect}
                                />

                                <div className="h-4 w-[1px] bg-white/5 mx-1" />

                                <div className="flex items-center gap-3">
                                    <button
                                        type="button"
                                        role="switch"
                                        aria-checked={isSpoiler}
                                        onClick={() => setIsSpoiler(!isSpoiler)}
                                        disabled={isProcessing}
                                        className={cn(
                                            "relative inline-flex h-5 w-9 flex-shrink-0 cursor-pointer items-center rounded-full border-[1.5px] transition-all duration-300 ease-in-out focus:outline-none",
                                            isSpoiler ? 'border-white bg-transparent' : 'border-white/30 bg-transparent'
                                        )}
                                    >
                                        <span
                                            aria-hidden="true"
                                            className={cn(
                                                "pointer-events-none inline-block h-2.5 w-2.5 transform rounded-full transition-all duration-300 ease-in-out ml-1",
                                                isSpoiler ? 'translate-x-3.5 bg-white shadow-[0_0_5px_rgba(255,255,255,0.5)]' : 'translate-x-0 bg-white/30'
                                            )}
                                        />
                                    </button>
                                    <span
                                        className={cn(
                                            "text-[11px] font-bold tracking-wider transition-colors uppercase select-none",
                                            isSpoiler ? 'text-white' : 'text-zinc-500 hover:text-zinc-400 cursor-pointer'
                                        )}
                                        onClick={() => !isProcessing && setIsSpoiler(!isSpoiler)}
                                    >
                                        Spoiler
                                    </span>
                                </div>
                            </div>

                            <span className={cn(
                                "text-[10px] font-mono tracking-tighter transition-colors",
                                charCount > MAX_LENGTH * 0.9 ? 'text-amber-500' : 'text-zinc-700'
                            )}>
                                {charCount}/{MAX_LENGTH}
                            </span>
                        </div>

                        <div className="flex gap-4">
                            {onCancel && (
                                <button
                                    onClick={handleCancel}
                                    disabled={isProcessing}
                                    className="px-4 py-1.5 text-zinc-500 text-xs font-bold uppercase tracking-wider hover:text-white transition-colors disabled:opacity-50"
                                >
                                    Hủy
                                </button>
                            )}
                            <button
                                onClick={handleSubmit}
                                disabled={isProcessing}
                                className={cn(
                                    "flex items-center gap-2 px-6 py-1.5 bg-white text-black text-xs font-bold uppercase tracking-widest rounded-sm transition-all",
                                    "hover:bg-zinc-200 active:scale-95 disabled:opacity-30 disabled:bg-white disabled:text-black/50 disabled:scale-100",
                                    "shadow-[0_4px_15px_rgba(255,255,255,0.1)]"
                                )}
                            >
                                {isProcessing ? (
                                    <>
                                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                        <span>{isUploadingImage ? 'Tải ảnh...' : 'Gửi...'}</span>
                                    </>
                                ) : (
                                    <>
                                        <Send className="w-3.5 h-3.5" />
                                        <span>{buttonText}</span>
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                )}
            </div>
            
            {/* Tooltip hint for pasting - Only on client after mount */}
            {mounted && user && charCount === 0 && !previewUrl && !isProcessing && (
                <div className="absolute top-4 right-4 pointer-events-none text-[10px] text-zinc-600 animate-pulse hidden md:block">
                    Mẹo: Bạn có thể dán (Paste) ảnh trực tiếp vào đây
                </div>
            )}
        </div>
    );
}
