import React from 'react';

interface CinematicFallbackProps {
    title?: string;
    className?: string;
    logoClassName?: string;
    variant?: 'poster' | 'backdrop';
    showTitle?: boolean;
    style?: React.CSSProperties;
}

/**
 * Reusable Cinematic Fallback UI for missing movie images
 * Updated to Minimalist Design with logo-footer.webp
 */
export const CinematicFallback = ({ 
    title, 
    className = "", 
    logoClassName,
    variant = 'poster',
    showTitle = false,
    style
}: CinematicFallbackProps) => {
    // Dynamic logo sizing based on variant (increased size)
    const defaultLogoClass = variant === 'backdrop' 
        ? "w-[35%] max-w-[110px]" 
        : "w-[75%] max-w-[150px]";
    
    const finalLogoClassName = logoClassName || defaultLogoClass;

    return (
        <div 
            className={`absolute inset-0 w-full h-full flex flex-col items-center justify-center p-4 text-center bg-[#2a2a2a] overflow-hidden group/fallback ${className}`}
            style={style}
        >
            {/* Logo with Enhanced Glow (Removed hover scale, increased default opacity and shadow) */}
            <div className={`relative z-10 ${finalLogoClassName} aspect-square flex items-center justify-center transition-all duration-500`}>
                <div className="absolute inset-0 bg-indigo-500/5 blur-3xl rounded-full animate-pulse" />
                <img 
                    src="/fallback-card.webp" 
                    alt="PhePhim" 
                    className="relative z-10 w-full h-auto object-contain opacity-55 group-hover/card:opacity-85 group-hover/fallback:opacity-85 transition-all duration-500 drop-shadow-[0_0_25px_rgba(255,255,255,0.25)]"
                />
            </div>

            {/* Hidden accessibility title */}
            {title && <span className="sr-only">{title}</span>}
        </div>
    );
};
