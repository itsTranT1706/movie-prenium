'use client';
 
import React from 'react';
import { Movie } from '@/types';
import MovieCard from '@/shared/components/ui/movie-card';
import { MovieGridSkeleton } from './MovieCardSkeleton';
import { NavigationLink } from '@/shared/components/ui';
import { Heart, Search, Film } from 'lucide-react';
 
/**
 * FavoritesSection Component - Editorial Style
 */
 
export interface FavoritesSectionProps {
  movies: Movie[];
  onRemove: (movieId: string) => void;
  isLoading?: boolean;
}
 
export const FavoritesSection: React.FC<FavoritesSectionProps> = ({
  movies,
  onRemove,
  isLoading = false,
}) => {
  const emptyState = (
    <div className="relative overflow-hidden w-full flex items-center justify-center min-h-[400px]">
      {/* Cinematic Watermark background */}
      <div className="absolute inset-0 flex items-center justify-center opacity-[0.02] pointer-events-none select-none overflow-hidden">
        <Film className="w-[320px] h-[320px] rotate-12" />
      </div>
 
      <div className="relative z-10 flex flex-col items-center justify-center py-24 px-8 text-center">
        {/* Glowing Heart Icon */}
        <div className="relative mb-8">
          <div className="absolute inset-0 bg-red-500/20 rounded-full blur-3xl animate-pulse"></div>
          <div className="relative flex items-center justify-center w-24 h-24 rounded-full bg-gradient-to-br from-red-600/10 to-transparent border border-red-500/20 shadow-[0_0_30px_rgba(239,68,68,0.1)]">
            <Heart className="w-10 h-10 text-red-500" />
          </div>
        </div>
 
        {/* Text content with Editorial Typography */}
        <h3 className="text-2xl md:text-3xl font-black text-white mb-4 tracking-tighter uppercase font-archivo">
          Danh sách của bạn đang trống
        </h3>
        <p className="text-zinc-500 text-base md:text-lg mb-10 max-w-md leading-relaxed font-medium">
          Lưu lại những bộ phim và series "tâm đắc" để dễ dàng xem lại bất cứ lúc nào ní nhé!
        </p>
 
        {/* Brutalist CTA Button */}
        <NavigationLink
          href="/movies"
          loadingType="fade"
          className="group relative inline-flex items-center gap-3 px-10 py-4 bg-[#E50914] hover:bg-[#F40612] text-white font-bold text-lg transition-all duration-300 shadow-[0_10px_30px_-10px_rgba(229,9,20,0.5)] hover:shadow-[0_15px_40px_-5px_rgba(229,9,20,0.6)] active:scale-95"
        >
          <Search className="w-5 h-5" />
          <span className="uppercase tracking-widest">Khám phá ngay</span>
          <div className="absolute inset-0 border border-white/20 scale-[1.03] opacity-0 group-hover:opacity-100 transition-all duration-300" />
        </NavigationLink>
      </div>
    </div>
  );
 
  return (
    <div className="py-2">
      {/* Standard Heading consistent with other tabs */}
      <h2 className="text-xl md:text-2xl font-bold text-white mb-6">
        Phim yêu thích ({movies.length})
      </h2>
 
      {isLoading ? (
        <MovieGridSkeleton count={8} aspectRatio="2:3" />
      ) : movies.length === 0 ? (
        <div className="py-12">{emptyState}</div>
      ) : (
        <div className="movie-grid-responsive">
          {movies.map((movie) => (
            <MovieCard
              key={movie.id}
              movie={{
                ...movie,
                year: movie.releaseDate ? new Date(movie.releaseDate).getFullYear() : movie.year
              } as any}
              enablePreview={false}
              onRemove={() => onRemove(movie.id)}
            />
          ))}
        </div>
      )}
    </div>
  );
};
