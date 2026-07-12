import React from 'react';
import { ChevronLeft } from 'lucide-react';
import { NavigationLink, PhePhimTooltip } from '@/shared/components/ui';
import { EpisodeListIcon } from '@/shared/components/icons';
import { EpisodeItem } from './episode-panel';

interface PlayerOverlayHeaderProps {
  showControls: boolean;
  isFullscreen: boolean;
  isMobile: boolean;
  movieId: string;
  episodes: EpisodeItem[];
  showEpisodePanel: boolean;
  setShowEpisodePanel: React.Dispatch<React.SetStateAction<boolean>>;
  handleControlInteraction: (e: React.TouchEvent | React.MouseEvent | any) => void;
}

export function PlayerOverlayHeader({
  showControls,
  isFullscreen,
  isMobile,
  movieId,
  episodes,
  showEpisodePanel,
  setShowEpisodePanel,
  handleControlInteraction
}: PlayerOverlayHeaderProps) {
  return (
    <div
      className={`relative px-4 pt-4 pb-3 mb-4 ${showControls ? 'pointer-events-auto' : 'pointer-events-none'}`}
      style={{ paddingTop: isFullscreen ? 'calc(16px + env(safe-area-inset-top))' : '16px' }}
      onTouchStart={handleControlInteraction}
      onTouchEnd={handleControlInteraction}
      onClick={handleControlInteraction}
      onDoubleClick={handleControlInteraction}
    >
      {/* Dark gradient band */}
      <div className="absolute inset-0 bg-gradient-to-b from-black/90 via-black/60 to-transparent pointer-events-none" />

      <div className="relative flex items-center justify-between w-full">
        {/* Left Group: Back Button + Title/Episode */}
        <div className="flex items-center gap-1">
          {/* Back button - only visible on mobile when not fullscreen */}
          {isMobile && !isFullscreen && (
            <NavigationLink
              href={`/movies/${movieId}`}
              className="p-2 -ml-2 text-white/90 hover:text-white transition-colors cursor-pointer shrink-0"
            >
              <ChevronLeft className="w-6 h-6" />
            </NavigationLink>
          )}
          
          <div className={`flex flex-col gap-0.5 ${isMobile && !isFullscreen ? 'pl-1' : 'pl-3'}`}>
            {/* Removed title and episode as requested */}
          </div>
        </div>

        {/* Episode List Toggle Button - Visible on mobile fullscreen and desktop */}
        {episodes.length > 0 && (!isMobile || isFullscreen) && (
          <PhePhimTooltip text="Danh sách các tập phim" position="bottom" widthClass="w-max whitespace-nowrap" disabled={isMobile}>
            <button
              onClick={() => setShowEpisodePanel(p => !p)}
              className={`flex items-center gap-1.5 transition-colors duration-200 cursor-pointer pr-3 ${showEpisodePanel ? 'text-white' : 'text-zinc-400 hover:text-white'
                }`}
            >
              <EpisodeListIcon size={isMobile ? 32 : 44} strokeWidth={1} className="phephim-icon" />
              <span className="text-xs md:text-sm font-semibold tracking-wide transition-colors duration-[250ms] hidden md:inline">Danh sách tập</span>
            </button>
          </PhePhimTooltip>
        )}
      </div>
    </div>
  );
}
