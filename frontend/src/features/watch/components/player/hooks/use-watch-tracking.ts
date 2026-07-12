import { useEffect, useRef, useCallback, useState } from 'react';
import { watchHistoryService } from '@/features/movies/api/watch-history.service';

export interface UseWatchTrackingOptions {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  isAuthenticated: boolean;
  movieId: string;
  episodeNumber?: number;
  serverName?: string;
  serverDisplayName?: string;
  progressKey: string;
  isPlaying: boolean;
  setIsPlaying: (playing: boolean) => void;
  setHasPlayed: (played: boolean) => void;
}

export function useWatchTracking({
  videoRef,
  isAuthenticated,
  movieId,
  episodeNumber,
  serverName,
  serverDisplayName,
  progressKey,
  isPlaying,
  setIsPlaying,
  setHasPlayed,
}: UseWatchTrackingOptions) {
  const [showResumePrompt, setShowResumePrompt] = useState(false);
  const [savedTime, setSavedTime] = useState(0);

  // Accept saved progress
  const acceptResume = useCallback(() => {
    if (videoRef.current) {
      const video = videoRef.current;
      const doSeek = () => {
        console.log('🎯 [Player] Seeking to saved time:', savedTime);
        video.play()
          .then(() => {
            setTimeout(() => {
              video.currentTime = savedTime;
              console.log('🎯 [Player] Set currentTime successfully:', video.currentTime);
            }, 100);
          })
          .catch(err => {
            console.log('Playback error, seeking anyway:', err);
            video.currentTime = savedTime;
          });
      };

      setIsPlaying(true);
      setHasPlayed(true);

      if (video.readyState >= 1) {
        doSeek();
      } else {
        const handleLoadedMetadata = () => {
          doSeek();
          video.removeEventListener('loadedmetadata', handleLoadedMetadata);
        };
        video.addEventListener('loadedmetadata', handleLoadedMetadata);
        // Trigger play to start loading
        video.play().catch(err => console.log('Playback error:', err));
      }
    }
    setShowResumePrompt(false);
  }, [savedTime, setIsPlaying, setHasPlayed, videoRef]);
  // Load Saved watch progress (LocalStorage & cross-device server sync fallback)
  useEffect(() => {
    // Reset savedTime to prevent progress carrying over from previous episode/movie
    setSavedTime(0);
    setShowResumePrompt(false);

    const loadProgress = async () => {
      let localTime = 0;
      try {
        const saved = localStorage.getItem(progressKey);
        if (saved) {
          localTime = parseFloat(saved);
        }
      } catch (e) {
        console.error('Failed to load saved local progress:', e);
      }

      let serverTime = 0;
      if (isAuthenticated) {
        try {
          let cleanSlug = movieId;
          if (movieId.includes('.tmdb.')) {
            cleanSlug = movieId.split('.tmdb.')[0];
          } else if (movieId.includes('.')) {
            cleanSlug = movieId.split('.')[0];
          }

          const response = await watchHistoryService.getHistory(50, 0);
          const historyItem = response.find(
            (item: any) =>
              (item.movieId === movieId ||
                item.movie?.id === movieId ||
                item.movie?.slug === movieId ||
                item.movie?.externalId === movieId ||
                item.movie?.slug === cleanSlug ||
                item.movie?.externalId === cleanSlug) &&
              (item.episodeNumber === (episodeNumber ?? null) ||
                (!item.episodeNumber && !episodeNumber)),
          );
          if (historyItem && historyItem.watchedTime > 30 && !historyItem.completed) {
            serverTime = historyItem.watchedTime;
          }
        } catch (err) {
          console.error('Failed to load saved server progress:', err);
        }
      }

      const bestTime = Math.max(localTime, serverTime);
      if (bestTime > 30) {
        setSavedTime(bestTime);

        let isAutoResume = false;
        try {
          const params = new URLSearchParams(window.location.search);
          isAutoResume = params.get('resume') === 'true';
        } catch (e) {
          console.error(e);
        }

        if (isAutoResume) {

          const video = videoRef.current;
          if (video) {
            const doSeek = () => {
              video.play()
                .then(() => {
                  setTimeout(() => {
                    video.currentTime = bestTime;
                  }, 150);
                })
                .catch(err => {
                  video.currentTime = bestTime;
                });
            };

            setIsPlaying(true);
            setHasPlayed(true);

            if (video.readyState >= 1) {
              doSeek();
            } else {
              const handleLoadedMetadata = () => {
                doSeek();
                video.removeEventListener('loadedmetadata', handleLoadedMetadata);
              };
              video.addEventListener('loadedmetadata', handleLoadedMetadata);
            }
          }
        } else {
          setShowResumePrompt(true);
          const timer = setTimeout(() => setShowResumePrompt(false), 8000);
          return () => clearTimeout(timer);
        }
      }
    };

    loadProgress();
  }, [progressKey, isAuthenticated, movieId, episodeNumber]);

  // Save progress periodically (every 10 seconds)
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !isAuthenticated) return;

    const interval = setInterval(async () => {
      if (isPlaying && video.currentTime > 5 && video.duration > 0) {
        const remaining = video.duration - video.currentTime;
        if (remaining > 15) {
          localStorage.setItem(progressKey, video.currentTime.toString());
          try {
            await watchHistoryService.updateProgress({
              movieId,
              episodeNumber,
              watchedTime: video.currentTime,
              duration: video.duration,
              serverName,
              serverDisplayName,
              flush: false,
            });
          } catch (err) {
            console.error('Failed to sync progress to server:', err);
          }
        } else {
          localStorage.removeItem(progressKey);
        }
      }
    }, 10000);

    return () => clearInterval(interval);
  }, [isPlaying, isAuthenticated, movieId, episodeNumber, progressKey, serverName, serverDisplayName]);

  // Keepalive beforeunload handler for closing/refreshing tab
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !isAuthenticated) return;

    const handleUnload = () => {
      if (video.currentTime > 5 && video.duration > 0) {
        localStorage.setItem(progressKey, video.currentTime.toString());
        const token = watchHistoryService.getAccessToken();
        if (!token) return;

        const payload = JSON.stringify({
          movieId,
          episodeNumber,
          watchedTime: video.currentTime,
          duration: video.duration,
          serverName,
          serverDisplayName,
          flush: true,
        });

        fetch('/api/v1/watch-history/progress', {
          method: 'POST',
          body: payload,
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
          },
          keepalive: true,
        });
      }
    };

    window.addEventListener('beforeunload', handleUnload);
    return () => {
      window.removeEventListener('beforeunload', handleUnload);
    };
  }, [isAuthenticated, movieId, episodeNumber, progressKey, serverName, serverDisplayName]);

  // Debounced pause synchronization
  const pauseTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const handlePauseSync = useCallback(() => {
    const video = videoRef.current;
    if (!video || !isAuthenticated) return;

    if (pauseTimeoutRef.current) {
      clearTimeout(pauseTimeoutRef.current);
    }

    pauseTimeoutRef.current = setTimeout(async () => {
      if (video.currentTime > 5 && video.duration > 0) {
        try {
          await watchHistoryService.updateProgress({
            movieId,
            episodeNumber,
            watchedTime: video.currentTime,
            duration: video.duration,
            serverName,
            serverDisplayName,
            flush: true,
          });
        } catch (err) {
          console.error('Failed to sync pause progress:', err);
        }
      }
    }, 1000);
  }, [isAuthenticated, movieId, episodeNumber, serverName, serverDisplayName]);

  return { handlePauseSync, savedTime, showResumePrompt, setShowResumePrompt, acceptResume };
}
