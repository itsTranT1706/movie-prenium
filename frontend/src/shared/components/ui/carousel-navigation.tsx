import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/shared/lib/utils';

interface CarouselNavigationProps {
    onPrev?: () => void;
    onNext?: () => void;
    prevClassName?: string;
    nextClassName?: string;
    containerClassName?: string;
    // For Swiper/Custom selectors
    prevId?: string;
    nextId?: string;
}

/**
 * Compact Circular Navigation Buttons
 * Small, round buttons with minimal design
 */
export function CarouselNavigation({ 
    onPrev, 
    onNext, 
    prevClassName, 
    nextClassName, 
    containerClassName,
    prevId,
    nextId
}: CarouselNavigationProps) {
    const baseBtnClass = "absolute top-1/2 -translate-y-1/2 z-50 w-4 h-16 md:w-6 md:h-20 bg-white/80 text-gray-800 flex items-center justify-center opacity-100 transition-all duration-200 hover:bg-white rounded-full";
    
    return (
        <div className={cn("absolute inset-0 pointer-events-none z-40", containerClassName)}>
            {/* Left Button */}
            <button
                id={prevId}
                onClick={onPrev}
                className={cn(
                    baseBtnClass, 
                    "-left-6 md:-left-8 lg:-left-12 pointer-events-auto", 
                    prevClassName,
                    prevId
                )}
                aria-label="Previous"
            >
                <ChevronLeft className="w-5 h-5 md:w-6 md:h-6" />
            </button>

            {/* Right Button */}
            <button
                id={nextId}
                onClick={onNext}
                className={cn(
                    baseBtnClass, 
                    "-right-6 md:-right-8 lg:-right-12 pointer-events-auto", 
                    nextClassName,
                    nextId
                )}
                aria-label="Next"
            >
                <ChevronRight className="w-5 h-5 md:w-6 md:h-6" />
            </button>
        </div>
    );
}
