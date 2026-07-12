import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface PlayerBufferingSpinnerProps {
  isBuffering: boolean;
}

export function PlayerBufferingSpinner({ isBuffering }: PlayerBufferingSpinnerProps) {
  return (
    <AnimatePresence>
      {isBuffering && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="absolute inset-0 bg-black/45 z-[15] flex items-center justify-center pointer-events-none"
        >
          <svg
            className="animate-spin w-16 h-16 text-[#e50914]"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
          >
            <circle
              className="opacity-20"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="1.5"
            />
            <path
              className="opacity-80"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V2C6.477 2 2 6.477 2 12h2zm2 5.291A7.962 7.962 0 014 12H2c0 3.042 1.135 5.824 3 7.938l1-2.647z"
            />
          </svg>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
