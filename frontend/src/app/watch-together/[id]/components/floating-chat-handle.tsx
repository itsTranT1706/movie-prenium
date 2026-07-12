'use client';

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CommentIcon } from '@/shared/components/icons/phephim-icons';

interface FloatingChatHandleProps {
    showPreview: boolean;
    lastPreview: string | null;
    hasUnread: boolean;
    typingCount: number;
    onOpen: () => void;
}

export function FloatingChatHandle({ showPreview, lastPreview, hasUnread, typingCount, onOpen }: FloatingChatHandleProps) {
    return (
        <div className="absolute right-0 top-1/2 -translate-y-1/2 z-[99999] flex flex-col items-end gap-2 pr-0">
            <AnimatePresence>
                {showPreview && lastPreview && (
                    <motion.div
                        initial={{ opacity: 0, x: 20, scale: 0.8 }}
                        animate={{ opacity: 1, x: -12, scale: 1 }}
                        exit={{ opacity: 0, x: 20, scale: 0.8 }}
                        className="bg-[#1a1a1a]/95 backdrop-blur-xl border border-white/15 px-4 py-2.5 rounded-2xl rounded-tr-none shadow-2xl max-w-[200px] pointer-events-none"
                    >
                        <p className="text-white/90 text-[13px] font-medium leading-snug line-clamp-2">
                            {lastPreview}
                        </p>
                        <div className="absolute -right-[6px] top-0 w-3 h-3 bg-[#1a1a1a] border-t border-r border-white/15 rotate-[15deg] z-[-1]" />
                    </motion.div>
                )}
            </AnimatePresence>

            <motion.button
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                whileHover={{ scale: 1.05, x: -2 }}
                onClick={onOpen}
                className="relative p-3.5 bg-[#141414]/90 hover:bg-[#1a1a1a] text-white rounded-l-2xl border-l border-t border-b border-white/10 shadow-2xl backdrop-blur-xl group flex items-center justify-center transition-all duration-300"
                title="Mở chat"
            >
                <div className="relative">
                    <CommentIcon size={36} strokeWidth={1} className="group-hover:text-white text-white/70 transition-colors" />

                    {hasUnread && (
                        <span className="absolute -top-1.5 -right-1.5 w-3 h-3 bg-[#ff3b30] rounded-full border-2 border-black shadow-[0_0_10px_rgba(255,59,48,0.6)] animate-pulse" />
                    )}

                    <AnimatePresence>
                        {typingCount > 0 && (
                            <motion.div
                                initial={{ scale: 0, opacity: 0 }}
                                animate={{ scale: 1, opacity: 1 }}
                                exit={{ scale: 0, opacity: 0 }}
                                className="absolute -bottom-1 -left-1 flex gap-[2px] bg-white/10 backdrop-blur-md px-1.5 py-1 rounded-full border border-white/10"
                            >
                                <span className="w-1 h-1 bg-white rounded-full animate-bounce [animation-delay:-0.3s]" />
                                <span className="w-1 h-1 bg-white rounded-full animate-bounce [animation-delay:-0.15s]" />
                                <span className="w-1 h-1 bg-white rounded-full animate-bounce" />
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>
            </motion.button>
        </div>
    );
}