'use client';

import { useState } from 'react';
import { X, Maximize2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Dialog, DialogContent } from '@/shared/components/ui/dialog';
import { cn } from '@/shared/lib/utils';

interface ZoomableImageProps {
    src: string;
    alt?: string;
    className?: string;
    containerClassName?: string;
    isSpoiler?: boolean;
    showSpoiler?: boolean;
    onSpoilerClick?: () => void;
    disabled?: boolean;
    maxHeight?: string;
}

export function ZoomableImage({ 
    src, 
    alt = "Image", 
    className, 
    containerClassName,
    isSpoiler,
    showSpoiler,
    onSpoilerClick,
    disabled,
    maxHeight
}: ZoomableImageProps) {
    const [isZoomed, setIsZoomed] = useState(false);

    const handleImageClick = (e: React.MouseEvent) => {
        if (disabled) return;
        if (isSpoiler && !showSpoiler) {
            onSpoilerClick?.();
            return;
        }
        setIsZoomed(true);
    };

    return (
        <>
            <div className={cn(
                "relative group/img", 
                !disabled ? "cursor-zoom-in" : "cursor-default",
                containerClassName
            )}>
                <img 
                    src={src} 
                    alt={alt} 
                    onClick={handleImageClick}
                    style={maxHeight ? { maxHeight } : undefined}
                    className={cn(
                        "rounded-lg border border-white/10 object-contain transition-all duration-500",
                        isSpoiler && !showSpoiler && "blur-[20px] select-none opacity-40 grayscale",
                        className
                    )}
                />
                
                {/* Overlay Hint */}
                {(!isSpoiler || showSpoiler) && !disabled && (
                    <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover/img:opacity-100 transition-opacity pointer-events-none">
                        <div className="bg-black/60 backdrop-blur-md p-2.5 rounded-full border border-white/10 shadow-2xl scale-90 group-hover/img:scale-100 transition-transform">
                            <Maximize2 className="w-5 h-5 text-white" />
                        </div>
                    </div>
                )}

                {isSpoiler && !showSpoiler && (
                    <div 
                        className="absolute inset-0 flex items-center justify-center cursor-pointer"
                        onClick={onSpoilerClick}
                    >
                        <span className="px-3 py-1 bg-black/60 backdrop-blur-sm rounded-full text-[10px] font-bold text-white tracking-widest border border-white/10 hover:bg-black/80 transition-colors">
                            NHẤP ĐỂ XEM ẢNH
                        </span>
                    </div>
                )}
            </div>

            <Dialog open={isZoomed} onOpenChange={(open: boolean) => !open && setIsZoomed(false)}>
                <DialogContent 
                    hideCloseButton
                    className="max-w-[95vw] max-h-[95vh] p-0 bg-transparent border-none shadow-none focus:outline-none z-[100]"
                >
                    <div className="relative w-full h-full flex items-center justify-center">
                        <AnimatePresence>
                            {isZoomed && (
                                <motion.div
                                    initial={{ opacity: 0, scale: 0.9 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    exit={{ opacity: 0, scale: 0.9 }}
                                    className="relative"
                                >
                                    <img 
                                        src={src} 
                                        alt={alt} 
                                        className="max-w-full max-h-[90vh] object-contain rounded-lg shadow-[0_0_50px_rgba(0,0,0,0.5)] border border-white/10"
                                    />
                                    <button 
                                        onClick={() => setIsZoomed(false)}
                                        className="absolute -top-12 right-0 p-2.5 bg-black/50 hover:bg-white/10 text-white rounded-full transition-all border border-white/10 backdrop-blur-md group"
                                    >
                                        <X className="w-6 h-6 transition-transform group-hover:rotate-90" />
                                    </button>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>
                </DialogContent>
            </Dialog>
        </>
    );
}
