'use client';

import { useState, useRef, useEffect } from 'react';
import { cleanHtml } from '@/shared/lib/utils';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface ExpandableTextProps {
    content: string;
    className?: string;
    maxLines?: number; // Kept for API compatibility, but logic currently uses fixed height
}

export function ExpandableText({ content, className = '', maxLines = 3 }: ExpandableTextProps) {
    const [isExpanded, setIsExpanded] = useState(false);
    const [isOverflowing, setIsOverflowing] = useState(false);
    const contentRef = useRef<HTMLDivElement>(null);
    const collapsedHeight = 72; // Approx height for 3 lines (text-sm + leading-relaxed)

    const cleanedText = cleanHtml(content);

    useEffect(() => {
        const checkOverflow = () => {
            const element = contentRef.current;
            if (element) {
                setIsOverflowing(element.scrollHeight > collapsedHeight);
            }
        };

        // Check on mount and resize
        checkOverflow();
        window.addEventListener('resize', checkOverflow);
        return () => window.removeEventListener('resize', checkOverflow);
    }, [content]);

    return (
        <div className={className}>
            <div className="relative">
                <motion.div
                    initial={false}
                    animate={{ height: isExpanded ? 'auto' : collapsedHeight }}
                    transition={{ duration: 0.4, ease: [0.4, 0, 0.2, 1] }}
                    className="overflow-hidden text-gray-300 text-sm leading-relaxed"
                >
                    <div ref={contentRef} className="whitespace-pre-wrap">
                        {cleanedText}
                    </div>
                </motion.div>

                {/* Gradient Mask for Fade Effect when collapsed */}
                <AnimatePresence>
                    {!isExpanded && isOverflowing && (
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="absolute bottom-0 left-0 right-0 h-16 bg-gradient-to-t from-[#0a0a0a] via-[#0a0a0a]/80 to-transparent pointer-events-none"
                        />
                    )}
                </AnimatePresence>
            </div>

            {/* Toggle Button */}
            {(isOverflowing || isExpanded) && (
                <button
                    onClick={() => setIsExpanded(!isExpanded)}
                    className="mt-2 text-xs font-bold text-white/90 hover:text-white flex items-center gap-1 transition-colors select-none group relative z-10"
                >
                    {isExpanded ? (
                        <>
                            Thu gọn <ChevronUp className="w-3 h-3 group-hover:-translate-y-0.5 transition-transform" />
                        </>
                    ) : (
                        <>
                            Xem thêm <ChevronDown className="w-3 h-3 group-hover:translate-y-0.5 transition-transform" />
                        </>
                    )}
                </button>
            )}
        </div>
    );
}
