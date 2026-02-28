
import React from 'react';

/**
 * A sleek, premium 'NEW' badge for highlighting new features in the UI.
 * Uses a gradient text effect with a subtle glow and pulse animation.
 */
export const NewBadge = ({ className = '' }: { className?: string }) => {
    return (
        <span
            className={`
                inline-flex items-center justify-center 
                px-1.5 py-0.5 ml-1.5 
                text-[9px] font-black uppercase tracking-widest leading-none
                text-transparent bg-clip-text bg-gradient-to-r from-[#ff5500] to-[#ff8800]
                border border-[#ff5500]/30 rounded-full
                bg-[#ff5500]/5
                shadow-[0_0_8px_rgba(255,85,0,0.3)] 
                animate-pulse
                backdrop-blur-sm
                ${className}
            `}
        >
            NEW
        </span>
    );
};
