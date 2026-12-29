import React, { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { ChevronRight } from 'lucide-react';

export interface EpisodeItem {
  id: string;
  number: number;
  name?: string;
  videoUrl?: string;
  /** Picture of this episode; without one the movie's is shown. */
  thumbnail?: string;
  duration?: number;
}

interface EpisodePanelProps {
  showEpisodePanel: boolean;
  setShowEpisodePanel: (show: boolean) => void;
  episodes: EpisodeItem[];
  title: string;
  episodeId?: string;
  moviePosterUrl?: string;
  onEpisodeSelect?: (id: string) => void;
  handleControlInteraction: (e: React.TouchEvent | React.MouseEvent | React.SyntheticEvent | any) => void;
}

export const EpisodePanel = ({
  showEpisodePanel,
  setShowEpisodePanel,
  episodes,
  title,
  episodeId,
  moviePosterUrl,
  onEpisodeSelect,
  handleControlInteraction,
}: EpisodePanelProps) => {
  const panelScrollContainerRef = useRef<HTMLDivElement>(null);
  const activeEpisodeRef = useRef<HTMLButtonElement>(null);

  // Auto-scroll active episode into view in side panel
  useEffect(() => {
    if (showEpisodePanel && activeEpisodeRef.current && panelScrollContainerRef.current) {
      const container = panelScrollContainerRef.current;
      const activeElement = activeEpisodeRef.current;

      const timer = setTimeout(() => {
        if (container && activeElement) {
          const containerHeight = container.clientHeight;
          const elemTop = activeElement.offsetTop;
          const elemHeight = activeElement.clientHeight;

          // Center the active episode item in the sidebar vertically
          const targetScroll = elemTop - (containerHeight / 2) + (elemHeight / 2);
          container.scrollTop = Math.max(0, targetScroll);
        }
      }, 50);
      return () => clearTimeout(timer);
    }
  }, [showEpisodePanel, episodeId]);

  if (!showEpisodePanel || episodes.length === 0) return null;

  return (
    <motion.div
      initial={{ x: '100%', opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      exit={{ x: '100%', opacity: 0 }}
      transition={{ type: 'spring', damping: 28, stiffness: 300 }}
      className="absolute top-0 right-0 bottom-0 z-50 w-80 md:w-[350px] flex flex-col bg-zinc-950/95 backdrop-blur-md border-l border-white/10 shadow-2xl pointer-events-auto"
      onTouchStart={handleControlInteraction as any}
      onTouchEnd={handleControlInteraction as any}
      onClick={handleControlInteraction as any}
    >
      {/* Panel Header */}
      <div className="flex flex-col gap-2 px-4 py-4 border-b border-white/10 shrink-0">
        <div className="flex items-center justify-between">
          <span className="text-sm font-black text-white truncate max-w-[240px] leading-tight">{title}</span>
          <button
            onClick={() => setShowEpisodePanel(false)}
            className="w-7 h-7 flex items-center justify-center rounded-full bg-zinc-800 hover:bg-zinc-700 text-zinc-400 hover:text-white transition-all cursor-pointer shrink-0"
          >
            <ChevronRight size={18} strokeWidth={2.5} />
          </button>
        </div>

        {/* Active episode status */}
        <div className="flex items-center gap-1.5 mt-1 text-[11px] font-medium text-zinc-400">
          <span className="text-[#e2b659] font-bold uppercase tracking-wider text-[10px]">Đang phát</span>
          <span className="text-zinc-600">•</span>
          <span>Tập {episodes.find(e => e.id === episodeId)?.number || 1}</span>
        </div>
      </div>

      {/* Episode List */}
      <div ref={panelScrollContainerRef} className="flex-1 overflow-y-auto py-2 space-y-1">
        {episodes.map(ep => {
          const isActive = ep.id === episodeId;
          const thumb = ep.thumbnail || moviePosterUrl;
          return (
            <button
              key={ep.id}
              ref={isActive ? activeEpisodeRef : null}
              onClick={() => {
                onEpisodeSelect?.(ep.id);
                setShowEpisodePanel(false);
              }}
              className={`w-full flex items-center gap-4 px-4 py-3 text-left transition-all cursor-pointer group ${
                isActive ? 'bg-white/5' : 'hover:bg-white/5'
              }`}
            >
              {/* Thumbnail - Enlarged to w-28 h-[63px] (16:9 ratio) */}
              <div
                className={`relative shrink-0 w-28 h-[63px] rounded-lg overflow-hidden border-2 transition-all ${
                  isActive
                    ? 'border-[#e2b659] shadow-[0_0_12px_rgba(226,182,89,0.25)]'
                    : 'border-zinc-800 group-hover:border-zinc-700'
                }`}
              >
                {thumb ? (
                  <img src={thumb} alt={`Tập ${ep.number}`} className="w-full h-full object-cover" loading="lazy" />
                ) : (
                  <div className="w-full h-full bg-zinc-800 flex items-center justify-center">
                    <svg
                      width="20"
                      height="20"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      className="text-zinc-600"
                    >
                      <polygon points="5,3 19,12 5,21" fill="currentColor" />
                    </svg>
                  </div>
                )}
              </div>

              {/* Episode info */}
              <div className="flex-1 min-w-0">
                <div
                  className={`text-sm font-semibold truncate leading-tight transition-colors ${
                    isActive ? 'text-[#e2b659] font-bold' : 'text-zinc-300 group-hover:text-white'
                  }`}
                >
                  Tập {ep.number}
                </div>
                {ep.name && ep.name !== `Tập ${ep.number}` && (
                  <div className="text-xs text-zinc-500 group-hover:text-zinc-400 truncate leading-tight mt-1">
                    {ep.name}
                  </div>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </motion.div>
  );
};
