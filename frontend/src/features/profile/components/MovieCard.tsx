'use client';

import React, { useState } from 'react';
import { Movie } from '@/types';
import { NavigationLink } from '@/shared/components/ui';
import { getWatchUrlId } from '@/shared/lib/utils/movie-url';
import { Trash2, Info, X } from 'lucide-react';
import { PlayIcon } from '@/shared/components/icons';

/**
 * MovieCard Component
 * Requirements: 3.2, 3.3, 3.4, 4.3, 5.4, 6.4
 * 
 * Reusable movie card with flexible aspect ratios and hover effects
 */

/**
 * Format server name to friendly Vietnamese label
 * Example: "#Hà Nội (Vietsub)" -> "Vietsub"
 */
function formatServerName(serverName?: string): string | undefined {
  if (!serverName) return undefined;

  const name = serverName.toLowerCase();

  // Check for subtitle types in the server name
  if (name.includes('vietsub') || name.includes('viet sub')) return 'Vietsub';
  if (name.includes('thuyết minh') || name.includes('thuyet minh')) return 'Thuyết minh';
  if (name.includes('lồng tiếng') || name.includes('long tieng')) return 'Lồng tiếng';
  if (name.includes('engsub') || name.includes('eng sub')) return 'Engsub';
  if (name.includes('raw')) return 'Raw';

  // If contains server + number only (like "server1"), hide it
  if (/^server\s*\d+$/i.test(name.trim())) {
    return undefined;
  }

  // Try to extract text in parentheses like "(Vietsub)" or "(Thuyết minh)"
  const parenMatch = serverName.match(/\(([^)]+)\)/);
  if (parenMatch) {
    return parenMatch[1]; // Return content inside parentheses
  }

  // Return original with first letter capitalized
  return serverName.charAt(0).toUpperCase() + serverName.slice(1);
}

/**
 * Format seconds into friendly hours/minutes string
 * Example: 3960s -> 66m -> "1h 06m"
 * Example: 1150s -> 19m -> "19m"
 */
function formatTime(seconds?: number): string {
  if (seconds === undefined || seconds === null) return '0m';
  const totalMinutes = Math.round(seconds / 60);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  if (hours > 0) {
    return `${hours}h ${minutes.toString().padStart(2, '0')}m`;
  }
  return `${minutes}m`;
}

export interface MovieCardMetadata {
  episode?: string;
  serverName?: string;
  serverDisplayName?: string;
  watchedAt?: Date;
  remainingTime?: string;
  watchedTime?: number;
  duration?: number;
}

export interface MovieCardProps {
  movie: Movie;
  aspectRatio?: '16:9' | '2:3';
  showProgress?: boolean;
  progress?: number;
  onRemove?: () => void;
  onPlay?: () => void;
  metadata?: MovieCardMetadata;
  layout?: 'vertical' | 'horizontal';
}

export const MovieCard: React.FC<MovieCardProps> = ({
  movie,
  aspectRatio = '2:3',
  showProgress = false,
  progress = 0,
  onRemove,
  onPlay,
  metadata,
  layout = 'vertical',
}) => {
  const [isHovered, setIsHovered] = useState(false);
  const [imageError, setImageError] = useState(false);

  const imageUrl = aspectRatio === '16:9'
    ? (movie.backdropUrl || movie.posterUrl)
    : (movie.posterUrl || movie.backdropUrl);

  const paddingBottom = aspectRatio === '16:9' ? '56.25%' : '150%';

  // Use slug.hash format for links, fallback to slug or internal ID
  const movieLink = getWatchUrlId(movie as any) || movie.slug || '';

  if (layout === 'horizontal') {
    return (
      <div
        className="group relative flex flex-row gap-4 items-center bg-transparent py-1 cursor-pointer w-full"
      >
        {/* Thumbnail Left (16:9) with Progress Bar below */}
        <div className="flex flex-col flex-shrink-0 w-[140px] sm:w-[180px]">
          <div className="relative w-full rounded-sm aspect-video overflow-hidden bg-netflix-secondary">
            {imageUrl && !imageError ? (
              <img
                src={imageUrl}
                alt={movie.title}
                className="absolute inset-0 w-full h-full object-cover"
                loading="lazy"
                onError={() => setImageError(true)}
              />
            ) : (
              <div className="absolute inset-0 flex items-center justify-center bg-netflix-elevated">
                <span className="text-text-tertiary text-[10px] text-center px-1 line-clamp-2">
                  {movie.title}
                </span>
              </div>
            )}

            {/* Play Icon Overlay */}
            <div className="absolute inset-0 flex items-center justify-center bg-black/10 group-hover:bg-black/30 transition-colors">
              {onPlay ? (
                <NavigationLink
                  href={`/watch/${movieLink}${metadata?.serverName || metadata?.episode ? '?' : ''}${metadata?.serverName ? `server=${encodeURIComponent(metadata.serverName || '')}` : ''}${metadata?.serverName && metadata?.episode ? '&' : ''}${metadata?.episode ? `episode=e${metadata.episode.match(/\d+/)?.[0] || '1'}` : ''}${metadata?.serverName || metadata?.episode ? '&' : '?'}resume=true`}
                  loadingType="fade"
                  className="w-8 h-8 sm:w-10 sm:h-10 rounded-full border border-white/80 bg-black/40 hover:bg-white hover:text-black hover:scale-105 flex items-center justify-center text-white transition-all duration-200 opacity-0 group-hover:opacity-100"
                >
                  <PlayIcon size={20} className="ml-0.5 sm:ml-1" />
                </NavigationLink>
              ) : null}
            </div>
          </div>
          
          {/* Progress bar outside thumbnail */}
          {showProgress && (
            <div className="w-full h-[3px] bg-zinc-800">
              <div
                className="h-full bg-red-600 transition-all duration-300"
                style={{ width: `${(metadata?.duration ?? 0) > 0 ? Math.min(progress, 100) : 0}%` }}
              />
            </div>
          )}
        </div>

        {/* Info Right */}
        <div className="flex-1 min-w-0 py-0 flex flex-col justify-center">
          {metadata && (
            <div className="mb-0.5">
              <span className="text-[11px] font-bold text-red-600 uppercase tracking-wider line-clamp-1">
                {metadata.episode ? `Tập ${metadata.episode.match(/\d+/)?.[0] || metadata.episode}` : (metadata.serverDisplayName || metadata.serverName ? formatServerName(metadata.serverDisplayName || metadata.serverName) : 'Đang xem')}
              </span>
            </div>
          )}
          
          <h3 className="text-[13px] sm:text-sm font-semibold text-white line-clamp-2 leading-snug mb-1">
            {movie.title}
          </h3>

          {/* Optional: Show remaining time or genres if needed */}
          {metadata && (metadata.duration ?? 0) > 0 && (
            <p className="text-[11px] text-zinc-400">
              {formatTime(metadata.watchedTime || 0)} / {formatTime(metadata.duration)}
            </p>
          )}
          {!metadata && movie.genres && movie.genres.length > 0 && (
            <p className="text-[11px] text-zinc-400 line-clamp-1">
              {movie.genres.slice(0, 2).join(', ')}
            </p>
          )}
        </div>

        {/* Remove button at the far right edge, small and subtle */}
        {onRemove && (
          <button
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onRemove();
            }}
            className="flex-shrink-0 p-2 text-zinc-600 hover:text-white rounded-full transition-colors active:scale-95"
            title="Xóa khỏi danh sách"
          >
            <X className="w-4 h-4 sm:w-5 sm:h-5" strokeWidth={2} />
          </button>
        )}
      </div>
    );
  }

  return (
    <div
      className="group relative profile-card-hover"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Image container */}
      <div className="relative w-full overflow-hidden rounded bg-netflix-secondary" style={{ paddingBottom }}>
        {imageUrl && !imageError ? (
          <img
            src={imageUrl}
            alt={movie.title}
            className="absolute inset-0 w-full h-full object-cover"
            loading="lazy"
            onError={() => setImageError(true)}
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center bg-netflix-elevated">
            <span className="text-text-tertiary text-sm text-center px-4">
              {movie.title}
            </span>
          </div>
        )}

        {/* Action overlay - Always visible */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/25 to-transparent flex flex-col justify-end p-3 pb-1.5">
          {/* Quick actions */}
          <div className="flex gap-2 mb-0.5">
            {onPlay ? (
              <NavigationLink
                href={`/watch/${movieLink}${metadata?.serverName || metadata?.episode ? '?' : ''}${metadata?.serverName ? `server=${encodeURIComponent(metadata.serverName || '')}` : ''}${metadata?.serverName && metadata?.episode ? '&' : ''}${metadata?.episode ? `episode=e${metadata.episode.match(/\d+/)?.[0] || '1'}` : ''}${metadata?.serverName || metadata?.episode ? '&' : '?'}resume=true`}
                loadingType="fade"
                className="flex items-center justify-center text-white/90 hover:text-white transition-all hover:scale-110 duration-200"
                title="Xem phim"
              >
                <PlayIcon size={36} />
              </NavigationLink>
            ) : (
              <NavigationLink
                href={`/movies/${movieLink}`}
                loadingType="fade"
                className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center profile-transition-fast"
                title="Chi tiết"
              >
                <Info className="w-4 h-4 text-white" />
              </NavigationLink>
            )}
          </div>
        </div>

        {/* Remove button */}
        {onRemove && (
          <button
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onRemove();
            }}
            className="absolute top-2.5 right-2.5 z-30 w-7 h-7 bg-white hover:bg-neutral-100 text-black rounded-md flex items-center justify-center shadow-md transition-all hover:scale-105 active:scale-90 cursor-pointer"
            title="Xóa khỏi danh sách"
          >
            <X className="w-3.5 h-3.5" strokeWidth={3} />
          </button>
        )}
      </div>

      {/* Progress bar - Separated from the card image */}
      {showProgress && (
        <div className="mt-2.5 w-full h-[4px] bg-zinc-700/50 rounded-full overflow-hidden">
          <div
            className="h-full bg-zinc-400 rounded-full transition-all duration-300"
            style={{ width: `${(metadata?.duration ?? 0) > 0 ? Math.min(progress, 100) : 0}%` }}
          />
        </div>
      )}

      {/* Movie info */}
      <div className="mt-2 px-1">
        {/* Metadata - Order: Progress bar -> Metadata -> Movie Title */}
        {metadata && (
          <div className="mb-1 flex flex-col gap-0.5">
            {/* Episode, watch time progress, and server name combined */}
            <p className="text-xs text-zinc-400 flex items-center gap-1.5 font-medium">
              {metadata.episode && <span>{metadata.episode}</span>}
              
              {(metadata.duration ?? 0) > 0 && (
                <>
                  {metadata.episode && <span>•</span>}
                  <span>
                    {formatTime(metadata.watchedTime || 0)} / {formatTime(metadata.duration)}
                  </span>
                </>
              )}

              {(metadata.serverDisplayName || metadata.serverName) && (
                <>
                  {(metadata.episode || (metadata.duration ?? 0) > 0) && <span>•</span>}
                  <span>{formatServerName(metadata.serverDisplayName || metadata.serverName)}</span>
                </>
              )}
            </p>
            {metadata.remainingTime && (
              <p className="text-xs text-text-tertiary">
                Còn {metadata.remainingTime}
              </p>
            )}
            {metadata.watchedAt && (
              <p className="text-xs text-text-tertiary">
                {new Date(metadata.watchedAt).toLocaleDateString('vi-VN')}
              </p>
            )}
          </div>
        )}

        <h3 className="text-sm font-semibold text-white line-clamp-2 leading-tight">
          {movie.title}
        </h3>

        {/* Genres (if no metadata) */}
        {!metadata && movie.genres && movie.genres.length > 0 && (
          <p className="text-xs text-text-secondary mt-1 line-clamp-1">
            {movie.genres.slice(0, 2).join(', ')}
          </p>
        )}
      </div>
    </div>
  );
};
