'use client';

import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Send, Image as ImageIcon, StickyNote, X, Plus, Loader2 } from 'lucide-react';
import { cn } from '@/shared/lib/utils';
import { GiphyPicker } from '@/shared/components/giphy-picker';
import { useImageUpload } from './use-image-upload';

interface ChatInputProps {
    onSendMessage: (content: string) => void;
    onSendImage: (file: File) => void;
    onSendTyping: (isTyping: boolean) => void;
    getTypingTimeoutRef: () => React.MutableRefObject<NodeJS.Timeout | null>;
    imageUploading: boolean;
}

export const ChatInput: React.FC<ChatInputProps> = ({ onSendMessage, onSendImage, onSendTyping, getTypingTimeoutRef, imageUploading }) => {
    const [inputValue, setInputValue] = useState('');
    const [showGiphy, setShowGiphy] = useState(false);
    const [showPlusMenu, setShowPlusMenu] = useState(false);
    const { selectedImage, imagePreview, uploading, handleImageSelect, handlePaste, clearImage } = useImageUpload();

    const pickerRef = useRef<HTMLDivElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const typingTimeoutRef = getTypingTimeoutRef();
    const isUploading = uploading || imageUploading;

    // Click outside to close Giphy
    React.useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (pickerRef.current && !pickerRef.current.contains(event.target as Node)) {
                setShowGiphy(false);
            }
        };
        if (showGiphy) {
            document.addEventListener('mousedown', handleClickOutside);
        }
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [showGiphy]);

    const removeImage = () => {
        clearImage();
        if (fileInputRef.current) fileInputRef.current.value = '';
    };

    const handleSend = () => {
        if (!inputValue.trim() && selectedImage) return;
        if (!inputValue.trim() && !selectedImage) return;

        if (selectedImage) {
            onSendImage(selectedImage);
            removeImage();
        }

        if (inputValue.trim()) {
            onSendMessage(inputValue.trim());
            setInputValue('');
        }

        if (typingTimeoutRef.current) {
            clearTimeout(typingTimeoutRef.current);
            typingTimeoutRef.current = null;
        }
        onSendTyping(false);
    };

    const handleGifSelect = (gif: any, e: any) => {
        e.preventDefault();
        if (!inputValue.trim()) return;
        onSendMessage(gif.images.original.url);
        setShowGiphy(false);
        if (typingTimeoutRef.current) {
            clearTimeout(typingTimeoutRef.current);
            typingTimeoutRef.current = null;
        }
        onSendTyping(false);
    };

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setInputValue(e.target.value);
        if (!typingTimeoutRef.current) {
            onSendTyping(true);
        }
        if (typingTimeoutRef.current) {
            clearTimeout(typingTimeoutRef.current);
        }
        typingTimeoutRef.current = setTimeout(() => {
            onSendTyping(false);
            typingTimeoutRef.current = null;
        }, 3000);
    };

    return (
        <div className="px-3 pb-3 pt-2 bg-[#121212] border-t border-white/5 shrink-0 z-10 relative">
            {/* Image Preview */}
            {imagePreview && (
                <div className="mb-3 relative inline-block group/preview">
                    <div className="rounded-xl overflow-hidden border border-white/5 shadow-2xl max-w-[200px] bg-black/20">
                        <img src={imagePreview} alt="Preview" className="w-full h-auto object-contain" />
                        {isUploading && (
                            <div className="absolute inset-0 flex items-center justify-center bg-black/40 backdrop-blur-[2px]">
                                <Loader2 className="w-6 h-6 text-white animate-spin" />
                            </div>
                        )}
                    </div>
                    {!isUploading && (
                        <button
                            onClick={removeImage}
                            className="absolute -top-2 -right-2 p-1.5 bg-zinc-900/90 border border-white/10 rounded-full text-white hover:bg-white/10 transition-all shadow-2xl z-20 hover:scale-110"
                        >
                            <X className="w-3.5 h-3.5" />
                        </button>
                    )}
                </div>
            )}

            {/* Giphy Picker Popover */}
            {showGiphy && (
                <div ref={pickerRef} className="z-[60]">
                    <GiphyPicker onSelect={handleGifSelect} onClose={() => setShowGiphy(false)} />
                </div>
            )}

            <div className="flex items-center gap-2 p-1.5 bg-black/40 rounded-xl border border-white/5 transition-all focus-within:border-white/10 focus-within:bg-black/60">
                <div className="flex-1 flex items-center relative gap-1">
                    <input
                        type="file"
                        ref={fileInputRef}
                        className="hidden"
                        accept="image/*"
                        onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) handleImageSelect(file);
                            setShowPlusMenu(false);
                        }}
                    />

                    <div className="relative flex items-center">
                        <button
                            type="button"
                            onClick={() => setShowPlusMenu(!showPlusMenu)}
                            className={cn(
                                "p-2.5 rounded-lg transition-all duration-300",
                                showPlusMenu ? 'text-white' : 'text-zinc-500 hover:text-white'
                            )}
                        >
                            <motion.div
                                animate={{ rotate: showPlusMenu ? 45 : 0 }}
                                transition={{ type: "spring", stiffness: 200, damping: 20 }}
                            >
                                <Plus className="h-5 w-5" />
                            </motion.div>
                        </button>

                        <AnimatePresence>
                            {showPlusMenu && (
                                <>
                                    <motion.div
                                        initial={{ opacity: 0 }}
                                        animate={{ opacity: 1 }}
                                        exit={{ opacity: 0 }}
                                        className="fixed inset-0 z-40"
                                        onClick={() => setShowPlusMenu(false)}
                                    />
                                    <motion.div
                                        initial={{ opacity: 0, y: 10, scale: 0.98 }}
                                        animate={{ opacity: 1, y: 0, scale: 1 }}
                                        exit={{ opacity: 0, y: 10, scale: 0.98 }}
                                        className="absolute bottom-full left-0 mb-4 w-52 bg-zinc-900/95 backdrop-blur-2xl border border-white/10 rounded-xl shadow-[0_20px_50px_rgba(0,0,0,0.5)] overflow-hidden z-50 p-1"
                                    >
                                        <button
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                fileInputRef.current?.click();
                                                setShowPlusMenu(false);
                                            }}
                                            className="w-full flex items-center gap-3 p-2.5 text-[13px] font-medium text-zinc-400 hover:text-white hover:bg-white/5 rounded-lg transition-all duration-200 group"
                                        >
                                            <ImageIcon className="h-4 w-4 text-zinc-400 group-hover:text-white transition-colors" />
                                            <span className="uppercase tracking-wider">Thêm hình ảnh</span>
                                        </button>

                                        <button
                                            onClick={(e) => {
                                                e.stopPropagation();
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
                        value={inputValue}
                        onChange={handleInputChange}
                        onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                        onPaste={handlePaste}
                        placeholder={`Nhắn tin...`}
                        className="flex-1 bg-transparent border-none text-[15px] text-zinc-200 placeholder-zinc-600 focus:ring-0 py-2 outline-none h-11"
                    />
                </div>
                <button
                    onClick={handleSend}
                    disabled={(!inputValue.trim() && !selectedImage) || isUploading}
                    className={cn(
                        "p-2.5 rounded-lg transition-all duration-300 mr-0.5",
                        (inputValue.trim() || selectedImage) && !isUploading
                            ? "bg-white text-black hover:bg-zinc-200 shadow-[0_4px_15px_rgba(255,255,255,0.1)] active:scale-95"
                            : "text-zinc-700 bg-white/5 cursor-not-allowed opacity-30"
                    )}
                >
                    <Send className="h-4.5 w-4.5" />
                </button>
            </div>
        </div>
    );
};