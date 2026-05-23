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
 * Premium Sidebar Navigation Buttons
 * Styled as tall, narrow sidebar buttons with glassmorphism
 * Requires "group" class on parent container to show/hide on hover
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
    const baseBtnClass = "absolute top-1/2 -translate-y-1/2 z-50 w-12 md:w-14 h-20 md:h-28 bg-black/50 backdrop-blur-md text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-300 hover:bg-black/80 hover:scale-x-110 active:scale-95";
    
    return (
        <div className={cn("absolute inset-0 pointer-events-none z-40", containerClassName)}>
            {/* Left Button */}
            <button
                id={prevId}
                onClick={onPrev}
                className={cn(
                    baseBtnClass, 
                    "left-0 -translate-x-2 group-hover:translate-x-0 rounded-r-2xl pointer-events-auto", 
                    prevClassName,
                    prevId
                )}
                aria-label="Previous"
            >
                <ChevronLeft className="w-8 h-8 md:w-10 md:h-10" />
            </button>

            {/* Right Button */}
            <button
                id={nextId}
                onClick={onNext}
                className={cn(
                    baseBtnClass, 
                    "right-0 translate-x-2 group-hover:translate-x-0 rounded-l-2xl pointer-events-auto", 
                    nextClassName,
                    nextId
                )}
                aria-label="Next"
            >
                <ChevronRight className="w-8 h-8 md:w-10 md:h-10" />
            </button>
        </div>
    );
}
