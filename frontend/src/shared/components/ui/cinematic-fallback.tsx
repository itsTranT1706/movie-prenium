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
 * Updated to Minimalist Design with logo-footer.png
 */
export const CinematicFallback = ({ 
    title, 
    className = "", 
    logoClassName,
    variant = 'poster',
    showTitle = false,
    style
}: CinematicFallbackProps) => {
    // Dynamic logo sizing based on variant
    const defaultLogoClass = variant === 'backdrop' 
        ? "w-1/4 max-w-[80px]" 
        : "w-2/3 max-w-[120px]";
    
    const finalLogoClassName = logoClassName || defaultLogoClass;

    return (
        <div 
            className={`absolute inset-0 w-full h-full flex flex-col items-center justify-center p-4 text-center bg-[#0a0a0a] overflow-hidden group/fallback ${className}`}
            style={style}
        >
            {/* Cinematic Background Elements */}
            <div className="absolute inset-0 bg-gradient-to-br from-zinc-900 via-black to-zinc-900 opacity-90" />
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(99,102,241,0.08)_0%,transparent_70%)]" />
            
            {/* Logo with Enhanced Glow */}
            <div className={`relative z-10 ${finalLogoClassName} aspect-square flex items-center justify-center transition-transform duration-500 group-hover/card:scale-110 group-hover/fallback:scale-110`}>
                <div className="absolute inset-0 bg-indigo-500/10 blur-3xl rounded-full animate-pulse" />
                <img 
                    src="/logo-footer.png" 
                    alt="PhePhim" 
                    className="relative z-10 w-full h-auto object-contain opacity-40 group-hover/card:opacity-70 group-hover/fallback:opacity-70 transition-all duration-500 drop-shadow-[0_0_20px_rgba(255,255,255,0.2)]"
                />
            </div>

            {/* Hidden accessibility title */}
            {title && <span className="sr-only">{title}</span>}

            {/* Netflix-style noise/grain overlay */}
            <div className="absolute inset-0 opacity-[0.05] pointer-events-none bg-[url('https://grainy-gradients.vercel.app/noise.svg')]" />
        </div>
    );
};
