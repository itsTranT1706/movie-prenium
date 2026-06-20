'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

export interface PhePhimTooltipProps {
  text: string;
  children: React.ReactNode;
  className?: string;
  widthClass?: string;
  position?: 'top' | 'bottom';
  align?: 'center' | 'left' | 'right';
  disabled?: boolean;
  forceShow?: boolean;
}

export function PhePhimTooltip({ 
  text, 
  children, 
  className = '', 
  widthClass = 'w-56',
  position = 'top',
  align = 'center',
  disabled = false,
  forceShow
}: PhePhimTooltipProps) {
  const [hoverShow, setHoverShow] = useState(false);

  // If forceShow is provided, use it. Otherwise, use hoverShow.
  const show = forceShow !== undefined ? forceShow : hoverShow;

  const isTop = position === 'top';

  const alignClass = 
    align === 'right' ? 'right-0' :
    align === 'left' ? 'left-0' :
    'left-1/2 -translate-x-1/2';

  const arrowAlignClass =
    align === 'right' ? 'right-4' :
    align === 'left' ? 'left-4' :
    'left-1/2 -translate-x-1/2';

  return (
    <div
      className={`relative flex items-center justify-center ${className}`}
      onMouseEnter={() => !disabled && setHoverShow(true)}
      onMouseLeave={() => !disabled && setHoverShow(false)}
    >
      <AnimatePresence>
        {!disabled && show && (
          <motion.div
            initial={{ 
              opacity: 0, 
              y: isTop ? 8 : -8, 
              x: align === 'center' ? '-50%' : 0,
              scale: 0.95 
            }}
            animate={{ 
              opacity: 1, 
              y: 0, 
              x: align === 'center' ? '-50%' : 0,
              scale: 1 
            }}
            exit={{ 
              opacity: 0, 
              y: isTop ? 8 : -8, 
              x: align === 'center' ? '-50%' : 0,
              scale: 0.95 
            }}
            transition={{ duration: 0.15, ease: 'easeOut' }}
            className={`absolute z-50 px-4 py-2.5 rounded-lg bg-gray-100/95 text-zinc-900 border border-white/20 shadow-2xl backdrop-blur-sm pointer-events-none select-none text-center ${widthClass} ${alignClass} ${
              isTop ? 'bottom-full mb-3' : 'top-full mt-3'
            }`}
            style={{
              boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.5), 0 0 1px rgba(255, 255, 255, 0.2)'
            }}
          >
            <p className="text-[11px] font-bold leading-normal tracking-wide whitespace-pre-line">
              {text}
            </p>
            {/* Arrow pointing at the target element */}
            <div className={`absolute w-0 h-0 border-l-[6px] border-l-transparent border-r-[6px] border-r-transparent ${arrowAlignClass} ${
              isTop 
                ? 'top-full border-t-[6px] border-t-gray-100/95' 
                : 'bottom-full border-b-[6px] border-b-gray-100/95'
            }`} />
          </motion.div>
        )}
      </AnimatePresence>
      {children}
    </div>
  );
}
