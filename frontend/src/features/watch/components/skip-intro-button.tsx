'use client';

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface SkipIntroButtonProps {
  isVisible: boolean;
  label: string;
  onAction: () => void;
  className?: string;
  isMobile?: boolean;
  isFullscreen?: boolean;
  duration?: number; // Duration in seconds for the fill effect
  isPlaying?: boolean;
}

export function SkipIntroButton({
  isVisible,
  label,
  onAction,
  className = 'absolute bottom-28 right-8',
  isMobile = false,
  isFullscreen = false,
  duration = 3,
  isPlaying = true
}: SkipIntroButtonProps) {
  const [startTime, setStartTime] = useState<number | null>(null);

  useEffect(() => {
    if (isVisible && startTime === null) {
      setStartTime(Date.now());
    } else if (!isVisible && startTime !== null) {
      setStartTime(null);
    }
  }, [isVisible, startTime]);

  const isMini = isMobile && !isFullscreen;

  return (
    <AnimatePresence>
      {isVisible && (
        <>
          <style>{`
            @keyframes fillProgress {
              from { width: 0%; }
              to { width: 100%; }
            }
          `}</style>
          <motion.button
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 5 }}
            onClick={(e) => {
              e.stopPropagation();
              onAction();
            }}
            onTouchStart={(e) => {
              e.stopPropagation();
            }}
            onTouchEnd={(e) => {
              e.stopPropagation();
            }}
            className={`z-30 bg-black/40 hover:bg-black/60 border-white hover:scale-105 hover:shadow-[0_10px_30px_rgba(0,0,0,0.5)] active:scale-95 transition-all duration-300 cursor-pointer overflow-hidden rounded-[2px] pointer-events-auto flex items-center justify-center ${
              isMini
                ? 'px-4 py-2 border-[1.5px]'
                : 'px-8 py-3 border-[2.5px]'
            } ${className}`}
            style={{ minWidth: isMini ? '140px' : '200px' }}
          >
            {/* Progress fill layer */}
            <div 
              className="absolute top-0 bottom-0 left-0 bg-white"
              style={{ 
                animation: `fillProgress ${duration}s linear forwards`,
                animationPlayState: isPlaying ? 'running' : 'paused',
              }}
            />
            {/* Label text with mix-blend-difference */}
            <span 
              className={`relative z-10 font-bold tracking-normal text-white mix-blend-difference leading-none ${
                isMini ? 'text-[12px]' : 'text-[16px]'
              }`}
              style={{ fontFamily: '"SF Pro Display", "SF Pro Text", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif' }}
            >
              {label}
            </span>
          </motion.button>
        </>
      )}
    </AnimatePresence>
  );
}
