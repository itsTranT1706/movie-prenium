import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { formatTime } from '@/shared/lib/subtitle-utils';

interface ResumePromptProps {
  show: boolean;
  savedTime: number;
  onCancel: () => void;
  onConfirm: () => void;
  hasError: boolean;
}

export const ResumePrompt = ({ show, savedTime, onCancel, onConfirm, hasError }: ResumePromptProps) => {
  return (
    <AnimatePresence>
      {show && !hasError && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 10 }}
          className="absolute bottom-20 left-4 z-40 bg-zinc-950/90 border border-white/10 p-4 rounded-xl flex flex-col gap-3 max-w-[280px] shadow-2xl backdrop-blur-md"
        >
          <div className="text-left">
            <h4 className="text-xs font-black uppercase tracking-wider text-white">Xem tiếp?</h4>
            <p className="text-[10px] text-zinc-400 mt-1 leading-relaxed">
              Bạn đã xem đến <strong className="text-white">{formatTime(savedTime)}</strong> trước đó. Tiếp tục từ điểm này?
            </p>
          </div>
          <div className="flex gap-2 justify-end">
            <button
              onClick={onCancel}
              className="px-3 py-1.5 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white text-[9px] font-black uppercase tracking-wider cursor-pointer"
            >
              Bỏ qua
            </button>
            <button
              onClick={onConfirm}
              className="px-3 py-1.5 rounded bg-white hover:bg-zinc-200 text-black text-[9px] font-black uppercase tracking-wider cursor-pointer"
            >
              Đồng ý
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
