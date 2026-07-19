'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ChevronDown, Play } from 'lucide-react';
import { apiClient } from '@/shared/lib/api';
import { getWatchUrlId } from '@/shared/lib/utils/movie-url';

interface CollectionMovie {
  id: string;
  title: string;
  posterUrl: string | null;
  slug: string | null;
  order: number;
}

interface Collection {
  id: string;
  name: string;
  movies: CollectionMovie[];
}

interface CollectionApiResponse {
  success: boolean;
  data?: Collection;
}

interface CollectionSelectorProps {
  movieId: string;
  currentMovieSlug: string;
}

export function CollectionSelector({ movieId, currentMovieSlug }: CollectionSelectorProps) {
  const router = useRouter();
  const [collection, setCollection] = useState<Collection | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchCollection = async () => {
      try {
        const response = await apiClient.get<CollectionApiResponse>(`/api/collections/movie/${movieId}`);
        if (response.data?.success && response.data?.data) {
          setCollection(response.data.data);
        }
      } catch (error) {
        console.error('[CollectionSelector] Failed to fetch collection:', error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchCollection();
  }, [movieId]);

  if (isLoading || !collection || collection.movies.length <= 1) {
    return null;
  }

  const currentMovie = collection.movies.find(m => 
    m.slug === currentMovieSlug || m.id === movieId
  );

  const handleSelectSeason = (movie: CollectionMovie) => {
    router.push(`/watch/${getWatchUrlId(movie as any) || movie.slug}`);
    setIsOpen(false);
  };

  return (
    <div className="relative mb-6">
      <div 
        className="flex items-center justify-between p-4 bg-zinc-900/80 border border-zinc-700 rounded-xl cursor-pointer hover:bg-zinc-800 transition-colors"
        onClick={() => setIsOpen(!isOpen)}
      >
        <div className="flex flex-col">
          <span className="text-sm text-zinc-400">Bộ sưu tập</span>
          <span className="font-semibold text-white">{collection.name}</span>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm text-zinc-300">
            {currentMovie ? `Phần ${currentMovie.order}` : 'Đang xem'}
          </span>
          <ChevronDown 
            className={`w-5 h-5 text-zinc-400 transition-transform ${isOpen ? 'rotate-180' : ''}`}
          />
        </div>
      </div>

      {isOpen && (
        <div className="absolute top-full left-0 right-0 mt-2 bg-zinc-900 border border-zinc-700 rounded-xl shadow-2xl z-50 max-h-80 overflow-y-auto">
          <div className="p-2">
            {collection.movies.map((movie) => {
              const isActive = movie.slug === currentMovieSlug || movie.id === movieId;
              
              return (
                <button
                  key={movie.id}
                  onClick={() => handleSelectSeason(movie)}
                  className={`w-full flex items-center gap-4 p-3 rounded-lg text-left transition-all ${
                    isActive 
                      ? 'bg-red-600 text-white' 
                      : 'hover:bg-zinc-800 text-zinc-300'
                  }`}
                >
                  <div className="relative w-16 h-24 flex-shrink-0 rounded-md overflow-hidden bg-zinc-800">
                    {movie.posterUrl ? (
                      <img 
                        src={movie.posterUrl} 
                        alt={movie.title} 
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-zinc-500">
                        <Play className="w-8 h-8" />
                      </div>
                    )}
                    {isActive && (
                      <div className="absolute inset-0 bg-black/30 flex items-center justify-center">
                        <Play className="w-8 h-8 text-white" />
                      </div>
                    )}
                  </div>
                  
                  <div className="flex flex-col flex-1 min-w-0">
                    <span className="text-xs font-medium text-zinc-400 uppercase">
                      Phần {movie.order}
                    </span>
                    <span className={`font-medium truncate ${isActive ? 'text-white' : 'text-zinc-200'}`}>
                      {movie.title}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
