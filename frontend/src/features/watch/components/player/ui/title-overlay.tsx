import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface TitleOverlayProps {
  isPlaying: boolean;
  hasPlayed: boolean;
  isMobile: boolean;
  logoUrl?: string | null;
  title: string;
  originalTitle?: string;
  mediaType?: string;
  releaseYear?: number | string;
  movieDuration?: string | number;
  rating?: number | string;
  serverDisplayName?: string;
  episodeNumber?: number | string;
  episodeName?: string;
  description?: string;
}

export const TitleOverlay = ({
  isPlaying,
  hasPlayed,
  isMobile,
  logoUrl,
  title,
  originalTitle,
  mediaType,
  releaseYear,
  movieDuration,
  rating,
  serverDisplayName,
  episodeNumber,
  episodeName,
  description,
}: TitleOverlayProps) => {
  return (
    <AnimatePresence>
      {!isPlaying && hasPlayed && !isMobile && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
          className="absolute inset-0 bg-black/75 z-10 flex flex-col justify-end pb-[8%] sm:pb-[10%] lg:pb-[12%] pl-6 sm:pl-10 md:pl-16 lg:pl-20 pr-8 pointer-events-none select-none"
        >
          <div className="flex flex-col items-start max-w-[90%] sm:max-w-[80%] lg:max-w-[60%] animate-in fade-in slide-in-from-left-8 duration-[400ms] ease-out">
            {/* Row 1: Logo or Fallback Title */}
            {logoUrl ? (
              <img
                src={logoUrl}
                alt={title}
                className="max-w-[180px] sm:max-w-[240px] md:max-w-[320px] lg:max-w-[400px] max-h-[60px] sm:max-h-[80px] md:max-h-[110px] lg:max-h-[150px] object-contain mb-2 sm:mb-4 filter drop-shadow-[0_8px_16px_rgba(0,0,0,0.65)]"
              />
            ) : (
              <h2 className="text-xl sm:text-3xl md:text-4xl lg:text-5xl font-black text-white mb-1 sm:mb-2 drop-shadow-[0_8px_24px_rgba(0,0,0,0.85)] tracking-tight leading-tight uppercase line-clamp-2">
                {title}
              </h2>
            )}

            {/* Row 2: Original Title */}
            {originalTitle && originalTitle !== title && (
              <div className="text-sm sm:text-base md:text-lg lg:text-2xl font-medium text-zinc-400 mb-1 sm:mb-2 drop-shadow-[0_2px_4px_rgba(0,0,0,0.6)] leading-tight line-clamp-2">
                {originalTitle}
              </div>
            )}

            {/* Row 3: Movie/Episode Info */}
            <div className="text-xs sm:text-sm md:text-base lg:text-lg font-medium text-zinc-300 drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)] truncate w-full mb-1">
              {mediaType === 'movie' || mediaType === 'single' || !mediaType ? (
                [
                  releaseYear,
                  movieDuration ? `${movieDuration} phút` : null,
                  rating ? `⭐ ${rating}` : null,
                ]
                  .filter(Boolean)
                  .join(' · ')
              ) : (
                [
                  serverDisplayName?.includes('Mùa') ||
                  serverDisplayName?.includes('Phần') ||
                  serverDisplayName?.includes('Season')
                    ? serverDisplayName
                    : null,
                  `Tập ${episodeNumber || 1}`,
                  movieDuration ? `${movieDuration} phút` : null,
                ]
                  .filter(Boolean)
                  .join(' · ')
              )}
            </div>

            {/* Row 3.5: Episode Title */}
            {mediaType !== 'movie' &&
              mediaType !== 'single' &&
              episodeName &&
              episodeName.replace(new RegExp(`^Tập ${episodeNumber || 1}( - )?`), '').trim() && (
                <div className="text-sm sm:text-base md:text-xl lg:text-2xl font-bold text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)] truncate w-full mb-1 sm:mb-3">
                  {episodeName.replace(new RegExp(`^Tập ${episodeNumber || 1}( - )?`), '').trim()}
                </div>
              )}

            {/* Row 4: Description */}
            {description && (
              <div className="text-[10px] sm:text-xs md:text-sm lg:text-base font-normal text-zinc-300 drop-shadow-[0_2px_4px_rgba(0,0,0,0.6)] line-clamp-2 sm:line-clamp-3 lg:line-clamp-4 leading-relaxed mt-1 sm:mt-2 max-w-[100%] sm:max-w-[95%] lg:max-w-[85%]">
                {description}
              </div>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
