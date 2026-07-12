import React from 'react';

interface SubtitleDisplayProps {
  subtitleStatus: string;
  isLoadingSubtitle: boolean;
  subPosition: number;
  currentSubtitleText: string | null;
  subColor: string;
  subBgOpacity: number;
  subFont: string;
  isMobile: boolean;
  subSize: number;
  subEdge: string;
}

export const SubtitleDisplay = ({
  subtitleStatus,
  isLoadingSubtitle,
  subPosition,
  currentSubtitleText,
  subColor,
  subBgOpacity,
  subFont,
  isMobile,
  subSize,
  subEdge
}: SubtitleDisplayProps) => {
  if (subtitleStatus === 'off') return null;

  return (
    <>
      {/* Subtitle Loading Indicator */}
      {isLoadingSubtitle && (
        <div
          className="absolute left-0 right-0 z-[5] flex justify-center pointer-events-none transition-[bottom] duration-300"
          style={{
            bottom: `${subPosition}%`
          }}
        >
          <div className="px-3 py-1 rounded-md bg-black/80 text-white text-sm flex items-center gap-2">
            <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"/>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
            </svg>
            Đang tải phụ đề...
          </div>
        </div>
      )}

      {/* Custom Subtitle Overlay */}
      {currentSubtitleText && !isLoadingSubtitle && (
        <div
          className="absolute left-0 right-0 z-[5] flex justify-center pointer-events-none transition-[bottom] duration-300 will-change-[bottom]"
          style={{
            bottom: `${subPosition}%`
          }}
        >
          <div
            className="px-3 py-1 rounded-md text-center"
            style={{
              color: subColor,
              background: `rgba(0,0,0,${subBgOpacity / 100})`,
              fontFamily: subFont,
              fontWeight: subFont.includes('Arial Narrow') ? '700' : 'normal',
              fontSize: isMobile ? `${Math.max(12, subSize * 0.8)}px` : `${subSize}px`,
              lineHeight: '1.5',
              maxWidth: '85%',
              WebkitTextStroke: subEdge === 'stroke' ? '1.5px black' : 'unset',
              textShadow: subEdge === 'shadow' ? '0 1px 4px rgba(0,0,0,0.9), 0 0 2px rgba(0,0,0,0.9)' : subEdge === 'stroke' ? '2px 2px 4px rgba(0,0,0,0.5)' : 'none',
              whiteSpace: 'pre-line',
              transform: 'translateZ(0)',
              willChange: 'contents',
            }}
          >
            {currentSubtitleText}
          </div>
        </div>
      )}
    </>
  );
};
