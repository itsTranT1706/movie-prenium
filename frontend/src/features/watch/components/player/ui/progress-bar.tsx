import React, { useEffect, useRef } from 'react';
import { formatTime } from '@/shared/lib/subtitle-utils';
import { previewAt, type PreviewTile } from '../../../lib/timeline-preview';

interface ProgressBarProps {
  currentTime: number;
  duration: number;
  bufferedEnd: number;
  hoverTime: number | null;
  preview: PreviewTile[];
  hoverPosition: number;
  isMobile: boolean;
  onSeekStart: (e: React.MouseEvent<HTMLInputElement> | React.TouchEvent<HTMLInputElement>) => void;
  onSeek: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onSeekEnd: (e: React.MouseEvent<HTMLInputElement> | React.TouchEvent<HTMLInputElement>) => void;
  onMouseMove: (e: React.MouseEvent<HTMLInputElement>) => void;
  onMouseLeave: () => void;
  skipIntroMarker?: any;
}

export const ProgressBar = ({
  currentTime,
  duration,
  bufferedEnd,
  hoverTime,
  preview,
  hoverPosition,
  isMobile,
  onSeekStart,
  onSeek,
  onSeekEnd,
  onMouseMove,
  onMouseLeave,
  skipIntroMarker,
}: ProgressBarProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const tile = hoverTime === null || isMobile ? null : previewAt(preview, hoverTime);

  // Handle marker dragging globally
  useEffect(() => {
    if (!skipIntroMarker?.draggingMarker) return;

    const handlePointerMove = (e: PointerEvent) => {
      if (!containerRef.current || duration <= 0) return;
      const rect = containerRef.current.getBoundingClientRect();
      let percent = (e.clientX - rect.left) / rect.width;
      percent = Math.max(0, Math.min(percent, 1));
      const newTime = percent * duration;
      skipIntroMarker.handleMarkerDrag(skipIntroMarker.draggingMarker, newTime, duration);
    };

    const handlePointerUp = () => {
      skipIntroMarker.setDraggingMarker(null);
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };
  }, [skipIntroMarker?.draggingMarker, duration, skipIntroMarker]);

  return (
    <div className="flex items-center gap-3 w-full">
      <span className="text-xs md:text-[13px] font-bold tabular-nums text-zinc-300">
        {formatTime(currentTime)}
      </span>
      <div ref={containerRef} className="relative flex-1 group/slider h-5 flex items-center cursor-pointer">
        {skipIntroMarker?.isMarking && (
          <style>{`
            .progress-bar-input::-webkit-slider-thumb {
              display: none !important;
              appearance: none !important;
              -webkit-appearance: none !important;
              width: 0 !important;
              height: 0 !important;
              opacity: 0 !important;
            }
            .progress-bar-input::-moz-range-thumb {
              display: none !important;
              appearance: none !important;
              width: 0 !important;
              height: 0 !important;
              opacity: 0 !important;
            }
          `}</style>
        )}
        <input
          type="range"
          min={0}
          max={duration || 100}
          value={currentTime}
          onMouseDown={onSeekStart}
          onTouchStart={onSeekStart}
          onChange={onSeek}
          onMouseUp={onSeekEnd}
          onTouchEnd={onSeekEnd}
          onMouseMove={onMouseMove}
          onMouseLeave={onMouseLeave}
          className="progress-bar-input w-full h-1 bg-white/20 rounded-lg appearance-none cursor-pointer accent-red-600 outline-none transition-all focus:outline-none focus:ring-0"
          style={{
            background: (() => {
              const playedPercent = duration ? (currentTime / duration) * 100 : 0;
              const bufferedPercent = duration ? Math.max(playedPercent, (bufferedEnd / duration) * 100) : 0;
              return `linear-gradient(to right, 
                #dc2626 0%, 
                #dc2626 ${playedPercent}%, 
                rgba(255, 255, 255, 0.4) ${playedPercent}%, 
                rgba(255, 255, 255, 0.4) ${bufferedPercent}%, 
                rgba(255, 255, 255, 0.15) ${bufferedPercent}%, 
                rgba(255, 255, 255, 0.15) 100%)`;
            })()
          }}
        />

        {/* Skip Intro Instagram-style Range Selector */}
        {skipIntroMarker?.isMarking && duration > 0 && (
          <div 
            className="absolute top-1/2 -translate-y-1/2 h-5 pointer-events-auto select-none rounded border border-white bg-gradient-to-r from-orange-500/10 via-pink-500/10 to-purple-600/10 shadow-[0_0_15px_rgba(236,72,153,0.3)]"
            style={{ 
              left: `${(skipIntroMarker.startTime / duration) * 100}%`,
              width: `${((skipIntroMarker.endTime - skipIntroMarker.startTime) / duration) * 100}%`
            }}
          >
            {/* Left Handle (Start Point) - Inner cap */}
            {(skipIntroMarker.markState === 'confirm' || skipIntroMarker.markState === 'marking_end') && (
              <div 
                className="absolute left-0 top-0 bottom-0 w-2.5 bg-zinc-950/80 border-r border-white rounded-l cursor-ew-resize hover:bg-zinc-900/90 active:bg-zinc-950 transition-all z-20 flex items-center justify-center backdrop-blur-sm"
                onPointerDown={(e) => { e.stopPropagation(); skipIntroMarker.setDraggingMarker('start'); }}
              >
                {/* Tiny white grab line inside handle */}
                <div className="w-[1px] h-2 bg-white/40" />
              </div>
            )}

            {/* Right Handle (End Point) - Inner cap */}
            {skipIntroMarker.markState === 'confirm' && (
              <div 
                className="absolute right-0 top-0 bottom-0 w-2.5 bg-zinc-950/80 border-l border-white rounded-r cursor-ew-resize hover:bg-zinc-900/90 active:bg-zinc-950 transition-all z-20 flex items-center justify-center shadow-md backdrop-blur-sm"
                onPointerDown={(e) => { e.stopPropagation(); skipIntroMarker.setDraggingMarker('end'); }}
              >
                {/* Tiny white grab line inside handle */}
                <div className="w-[1px] h-2 bg-white/40" />
              </div>
            )}
          </div>
        )}

        {/* Tooltip */}
        {hoverTime !== null && duration > 0 && !isMobile && (
          <div
            className="absolute bottom-6 z-30 pointer-events-none flex flex-col items-center -translate-x-1/2"
            // A picture stays inside of the bar at both ends; the plain time follows the pointer.
            style={{ left: tile ? `clamp(${tile.width / 2}px, ${hoverPosition}%, calc(100% - ${tile.width / 2}px))` : `${hoverPosition}%` }}
          >
            {tile && (
              <div
                className="mb-2 rounded-md border-2 border-white/90 bg-zinc-900 box-content shadow-2xl"
                style={{ width: tile.width, height: tile.height, backgroundImage: `url("${tile.url}")`, backgroundPosition: `-${tile.x}px -${tile.y}px` }}
              />
            )}
            <div className="bg-white text-black text-[10px] font-black px-2 py-1.5 rounded shadow-xl leading-none whitespace-nowrap">
              {formatTime(hoverTime)}
            </div>
            {/* Arrow pointing down */}
            <div className="w-0 h-0 border-l-[4px] border-r-[4px] border-t-[4px] border-l-transparent border-r-transparent border-t-white mt-[-1px]" />
          </div>
        )}
      </div>
      <span className="text-xs md:text-[13px] font-bold tabular-nums text-zinc-300">
        {formatTime(duration)}
      </span>
    </div>
  );
};
