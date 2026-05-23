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
 */
export const CinematicFallback = ({ 
    title, 
    className = "", 
    logoClassName = "w-2/3 max-w-[120px]",
    variant = 'backdrop',
    showTitle = false,
    style
}: CinematicFallbackProps) => {
    return (
        <div 
            className={`absolute inset-0 w-full h-full flex flex-col items-center justify-center p-6 text-center bg-[#141414] overflow-hidden group/fallback ${className}`}
            style={style}
        >
            {/* Cinematic Background Elements */}
            <div className="absolute inset-0 bg-gradient-to-br from-zinc-900 via-black to-zinc-900 opacity-80" />
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.03)_0%,transparent_70%)]" />
            
            {/* Logo with Glow */}
            <div className={`relative z-10 ${logoClassName} aspect-square flex items-center justify-center transition-transform duration-500 group-hover/card:scale-110 group-hover/fallback:scale-110`}>
                <div className="absolute inset-0 bg-white/5 blur-3xl rounded-full animate-pulse" />
                <img 
                    src="/logo-phephim-remake.png" 
                    alt="PhePhim" 
                    className="relative z-10 w-full h-auto object-contain opacity-20 group-hover/card:opacity-40 group-hover/fallback:opacity-40 transition-opacity drop-shadow-[0_0_20px_rgba(255,255,255,0.1)]"
                />
            </div>

            {/* Optional Title Fallback */}
            {showTitle && title && (
                <div className="relative z-10 mt-4 px-4">
                    <h4 className="text-xs sm:text-sm font-bold text-gray-500 line-clamp-2 uppercase tracking-tight opacity-60">
                        {title}
                    </h4>
                </div>
            )}

            {/* Netflix-style noise/grain overlay */}
            <div className="absolute inset-0 opacity-[0.03] pointer-events-none bg-[url('https://grainy-gradients.vercel.app/noise.svg')]" />
        </div>
    );
};
