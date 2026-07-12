import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { PlayIcon, PauseIcon, SeekBackward10Icon, SeekForward10Icon } from '@/shared/components/icons';

interface PlayerMobileControlsProps {
  isMobile: boolean;
  showControls: boolean;
  isFullscreen: boolean;
  isPlayerRotated: boolean;
  isPlaying: boolean;
  handleControlInteraction: (e: React.TouchEvent | React.MouseEvent | any) => void;
  seekBackward10: () => void;
  seekForward10: () => void;
  handlePlayPause: () => void;
}

export function PlayerMobileControls({
  isMobile,
  showControls,
  isFullscreen,
  isPlayerRotated,
  isPlaying,
  handleControlInteraction,
  seekBackward10,
  seekForward10,
  handlePlayPause
}: PlayerMobileControlsProps) {
  return (
    <AnimatePresence>
      {isMobile && showControls && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          className={`absolute left-1/2 -translate-x-1/2 -translate-y-1/2 z-30 pointer-events-auto flex items-center justify-center select-none ${isFullscreen ? 'top-1/2' : 'top-[43%]'} ${(!isFullscreen || isPlayerRotated) ? 'gap-4' : 'gap-14'}`}
          onTouchStart={handleControlInteraction}
          onTouchEnd={handleControlInteraction}
          onClick={handleControlInteraction}
          onDoubleClick={handleControlInteraction}
        >
          {/* Rewind Button */}
          <motion.button
            whileTap={{ scale: 0.85 }}
            className="p-3 active:scale-95 text-white active:opacity-75 transition-all cursor-pointer flex items-center justify-center"
            onClick={(e) => {
              e.stopPropagation();
              seekBackward10();
            }}
            onTouchStart={(e) => {
              e.stopPropagation();
            }}
            onTouchEnd={(e) => {
              e.preventDefault();
              e.stopPropagation();
              seekBackward10();
            }}
          >
            <SeekBackward10Icon size={36} className="text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.6)]" />
          </motion.button>

          {/* Play / Pause Button */}
          <motion.button
            whileTap={{ scale: 0.85 }}
            className="p-4 active:scale-90 text-white active:opacity-75 transition-all cursor-pointer flex items-center justify-center"
            onClick={(e) => {
              e.stopPropagation();
              handlePlayPause();
            }}
            onTouchStart={(e) => {
              e.stopPropagation();
            }}
            onTouchEnd={(e) => {
              e.preventDefault();
              e.stopPropagation();
              handlePlayPause();
            }}
          >
            {isPlaying ? (
              <PauseIcon size={52} className="text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.6)]" />
            ) : (
              <PlayIcon size={52} className="text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.6)]" />
            )}
          </motion.button>

          {/* Fast Forward Button */}
          <motion.button
            whileTap={{ scale: 0.85 }}
            className="p-3 active:scale-95 text-white active:opacity-75 transition-all cursor-pointer flex items-center justify-center"
            onClick={(e) => {
              e.stopPropagation();
              seekForward10();
            }}
            onTouchStart={(e) => {
              e.stopPropagation();
            }}
            onTouchEnd={(e) => {
              e.preventDefault();
              e.stopPropagation();
              seekForward10();
            }}
          >
            <SeekForward10Icon size={36} className="text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.6)]" />
          </motion.button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
