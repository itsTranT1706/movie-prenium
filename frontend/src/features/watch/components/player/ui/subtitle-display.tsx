import React from 'react';
import { Oswald } from 'next/font/google';
import { subtitleFontSize } from '../../../lib/subtitle-style';

const subtitleFont = Oswald({ weight: '500', subsets: ['latin', 'vietnamese'], display: 'swap', preload: false });

interface SubtitleDisplayProps {
  subtitleStatus: string;
  isLoadingSubtitle: boolean;
  subPosition: number;
  currentSubtitleText: string | null;
  /** The same moment in a second language, shown smaller under the first. */
  secondSubtitleText: string;
  subColor: string;
  subBgOpacity: number;
  subSize: number;
  subEdge: string;
}

export const SubtitleDisplay = ({
  subtitleStatus,
  isLoadingSubtitle,
  subPosition,
  currentSubtitleText,
  secondSubtitleText,
  subColor,
  subBgOpacity,
  subSize,
  subEdge
}: SubtitleDisplayProps) => {
  if (subtitleStatus === 'off') return null;

  return (
    <div className="absolute inset-0 z-[5] pointer-events-none" style={{ containerType: 'size' }}>
      {/* Subtitle Loading Indicator */}
      {isLoadingSubtitle && (
        <div
          className="absolute left-0 right-0 flex justify-center transition-[bottom] duration-300"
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
      {(currentSubtitleText || secondSubtitleText) && !isLoadingSubtitle && (
        <div
          className="absolute left-0 right-0 flex justify-center transition-[bottom] duration-300 will-change-[bottom]"
          style={{
            bottom: `${subPosition}%`
          }}
        >
          <div
            className="px-3 py-1 rounded-md text-center"
            style={{
              color: subColor,
              background: `rgba(0,0,0,${subBgOpacity / 100})`,
              fontFamily: subtitleFont.style.fontFamily,
              fontWeight: '500',
              fontSize: subtitleFontSize(subSize),
              lineHeight: '1.3',
              maxWidth: '85%',
              WebkitTextStroke: subEdge === 'stroke' ? '1.5px black' : 'unset',
              textShadow: subEdge === 'shadow' ? '0 0 4px rgba(0,0,0,0.9), 0 2px 4px rgba(0,0,0,0.8)' : subEdge === 'stroke' ? '2px 2px 4px rgba(0,0,0,0.5)' : 'none',
              whiteSpace: 'pre-line',
              transform: 'translateZ(0)',
              willChange: 'contents',
            }}
          >
            {currentSubtitleText}
            {secondSubtitleText && <div style={{ fontSize: '0.75em', opacity: 0.85 }}>{secondSubtitleText}</div>}
          </div>
        </div>
      )}
    </div>
  );
};
