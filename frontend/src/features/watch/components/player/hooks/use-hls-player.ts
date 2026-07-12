import { useEffect, useCallback } from 'react';
import Hls from 'hls.js';

interface UseHlsPlayerProps {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  hlsRef: React.MutableRefObject<Hls | null>;
  m3u8Url?: string;
  episodeNumber?: number;
  episodeId?: string;
  movieId?: string;
  isMobile: boolean;
  isIOS: boolean;
  useNativeApplePlayer: boolean;
  setHasError: (val: boolean) => void;
  setErrorMessage: (val: string) => void;
  setHasPlayed: (val: boolean) => void;
  setCurrentTime: (val: number) => void;
  setDuration: (val: number) => void;
  setIsPlaying: (val: boolean) => void;
  setIsBuffering: (val: boolean) => void;
  adSegmentsRef: React.MutableRefObject<{ start: number; end: number; duration: number }[]>;
  currentFragIsAdRef: React.MutableRefObject<boolean>;
  currentFragAdEndTimeRef: React.MutableRefObject<number | null>;
  adMovieTypeRef: React.MutableRefObject<'hashed' | 'segment' | 'none' | 'unknown'>;
  adPtsOffsetRef: React.MutableRefObject<number>;
  prevEpisodeNumberRef: React.MutableRefObject<number | undefined>;
  preservedTimeRef: React.MutableRefObject<number>;
  wasPlayingRef: React.MutableRefObject<boolean>;
  setIsAdActive: (val: boolean) => void;
  setCurrentAdEnd: (val: number | null) => void;
}

export const useHlsPlayer = ({
  videoRef,
  hlsRef,
  m3u8Url,
  episodeNumber,
  episodeId,
  movieId,
  isMobile,
  isIOS,
  useNativeApplePlayer,
  setHasError,
  setErrorMessage,
  setHasPlayed,
  setCurrentTime,
  setDuration,
  setIsPlaying,
  setIsBuffering,
  adSegmentsRef,
  currentFragIsAdRef,
  currentFragAdEndTimeRef,
  adMovieTypeRef,
  adPtsOffsetRef,
  prevEpisodeNumberRef,
  preservedTimeRef,
  wasPlayingRef,
  setIsAdActive,
  setCurrentAdEnd
}: UseHlsPlayerProps) => {
  const isAdFileName = (name: string): boolean => {
    if (name.includes('_ad_')) return true;
    if (name.includes('/ad/')) return true;
    if (/^0{2,}\d*\.ts$/.test(name) || /^\d{5,}\.ts$/.test(name)) return true;
    if (/^segment_\d+\.s$/.test(name)) return true;
    if (/^segment_\d+\.ts$/.test(name)) return true;
    return false;
  };

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    setHasError(false);
    setErrorMessage('');
    setHasPlayed(false);

    if (prevEpisodeNumberRef.current !== episodeNumber) {

      preservedTimeRef.current = 0;
      prevEpisodeNumberRef.current = episodeNumber;
      setCurrentTime(0);
      setDuration(0);
      setIsPlaying(false);
      setIsBuffering(true);
    }

    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }

    if (Hls.isSupported()) {
      const hlsConfig: any = {
        enableWorker: true,
        startLevel: -1,
      };

      hlsConfig.pLoader = function (config: any) {
        let loader = new Hls.DefaultConfig.loader(config);
        this.abort = () => loader.abort();
        this.destroy = () => loader.destroy();
        this.load = (context: any, config: any, callbacks: any) => {
          const originalOnSuccess = callbacks.onSuccess;
          callbacks.onSuccess = (response: any, stats: any, context: any) => {
            if (response.data && typeof response.data === 'string') {
              if (response.url.includes('.m3u8') || response.data.includes('#EXTM3U')) {
                let lines = response.data.split('\n');
                let newLines: string[] = [];
                let adSegments: { start: number; end: number; duration: number }[] = [];
                let currentTime = 0;
                let inAd = false;
                let adStart = 0;
                let hasAds = false;

                const firstAdLine = lines.find((line: string) => isAdFileName(line));
                if (firstAdLine) {
                  if (firstAdLine.includes('_ad_')) {
                    adMovieTypeRef.current = 'hashed';
                  } else if (firstAdLine.includes('/ad/')) {
                    adMovieTypeRef.current = 'segment';
                  } else {
                    adMovieTypeRef.current = 'hashed';
                  }
                } else {
                  adMovieTypeRef.current = 'none';
                }

                for (let i = 0; i < lines.length; i++) {
                  let line = lines[i];

                  if (line.startsWith('#EXTINF:')) {
                    const durationMatch = line.match(/#EXTINF:([\d.]+)/);
                    const duration = durationMatch ? parseFloat(durationMatch[1]) : 0;
                    const nextLine = lines[i + 1] || '';
                    const isAdSegment = isAdFileName(nextLine);

                    if (isAdSegment && !inAd) {
                      inAd = true;
                      adStart = currentTime;
                      hasAds = true;
                      newLines.push('#EXT-X-DISCONTINUITY');
                    } else if (!isAdSegment && inAd) {
                      inAd = false;
                      adSegments.push({ start: adStart, end: currentTime, duration: currentTime - adStart });
                      newLines.push('#EXT-X-DISCONTINUITY');
                    }

                    newLines.push(line);
                    if (nextLine) newLines.push(nextLine);
                    currentTime += duration;
                    i++;
                  } else {
                    newLines.push(line);
                  }
                }

                if (inAd) {
                  adSegments.push({ start: adStart, end: currentTime, duration: currentTime - adStart });
                }

                adSegmentsRef.current = adSegments;
                response.data = newLines.join('\n');
              }
            }
            originalOnSuccess(response, stats, context);
          };
          loader.load(context, config, callbacks);
        };
      };

      const hls = new Hls(hlsConfig);
      hlsRef.current = hls;

      if (m3u8Url) {
        hls.loadSource(m3u8Url);
        hls.attachMedia(video);
      }

      hls.on(Hls.Events.MANIFEST_PARSED, (event, data) => {
        setIsBuffering(false);
        if (preservedTimeRef.current > 0) {

          video.currentTime = preservedTimeRef.current;
          if (wasPlayingRef.current) {
            video.play().catch(err => console.warn('Play blocked:', err));
          }
          preservedTimeRef.current = 0;
          wasPlayingRef.current = false;
        } else if (isMobile) {
          video.play().catch(() => { });
        }
      });

      hls.on(Hls.Events.FRAG_CHANGED, (event, data) => {
        const url = data.frag.url;
        const name = url.split('/').pop() || '';
        const isAd = isAdFileName(name);
        
        currentFragIsAdRef.current = isAd;

        if (isAd) {
          const fragM3u8Start = data.frag.start;
          const videoCurrentTime = videoRef.current?.currentTime ?? 0;
          const measuredPtsOffset = videoCurrentTime - fragM3u8Start;
          adPtsOffsetRef.current = measuredPtsOffset;
          
          const adGroup = adSegmentsRef.current.find(ad => fragM3u8Start >= ad.start - 1.0 && fragM3u8Start < ad.end + 1.0);
          const adGroupEndM3u8 = adGroup ? adGroup.end : (fragM3u8Start + data.frag.duration);
          
          const adGroupEndPts = adGroupEndM3u8 + measuredPtsOffset;
          currentFragAdEndTimeRef.current = adGroupEndPts;
        } else {
          currentFragAdEndTimeRef.current = null;
        }
      });

      hls.on(Hls.Events.ERROR, (event, data) => {
        if (data.fatal) {
          switch (data.type) {
            case Hls.ErrorTypes.NETWORK_ERROR:
              hls.startLoad();
              break;
            case Hls.ErrorTypes.MEDIA_ERROR:
              hls.recoverMediaError();
              break;
            default:
              setHasError(true);
              setErrorMessage('Lỗi tải luồng phát HLS');
              hls.destroy();
              break;
          }
        }
      });
    } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
      if (m3u8Url) video.src = m3u8Url;

      if (preservedTimeRef.current > 0) {
        const restoreTime = () => {
          if (video.readyState >= 1 && preservedTimeRef.current > 0) {

            video.currentTime = preservedTimeRef.current;
            if (wasPlayingRef.current) {
              video.play().catch(err => console.warn('Play blocked:', err));
            }
            preservedTimeRef.current = 0;
            wasPlayingRef.current = false;
            video.removeEventListener('loadedmetadata', restoreTime);
          }
        };
        video.addEventListener('loadedmetadata', restoreTime);
      }
    } else {
      setHasError(true);
      setErrorMessage('Trình duyệt không hỗ trợ phát HLS');
    }

    return () => {
      const video = videoRef.current;
      if (video && video.currentTime > 0) {
        preservedTimeRef.current = video.currentTime;
        wasPlayingRef.current = !video.paused;

        localStorage.setItem(`phephim_progress_${movieId}_ep${episodeNumber || '1'}`, video.currentTime.toString());
      }
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
    };
  }, [m3u8Url, isMobile, movieId, episodeId, episodeNumber]);

  const handleSkipAd = useCallback((e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const video = videoRef.current;
    const hls = hlsRef.current;
    if (!video || !hls) return;

    // Get the playlist fragments directly from Hls.js
    const level = hls.levels?.[hls.currentLevel];
    const fragments = level?.details?.fragments;
    if (!fragments || fragments.length === 0) return;

    const getCleanFilename = (url: string) => (url.split('?')[0]).split('/').pop() || '';
    const isAdFrag = (f: any) => {
      const name = getCleanFilename(f.url || '');
      return isAdFileName(name);
    };

    // Convert current video.currentTime to M3U8 timeline using measured ptsOffset
    const m3u8Time = video.currentTime - adPtsOffsetRef.current;

    // Find the fragment index that contains m3u8Time
    let currentFragIdx = fragments.findIndex((f: any) => m3u8Time >= f.start && m3u8Time < f.start + f.duration);
    if (currentFragIdx < 0) {
      currentFragIdx = fragments.reduce((best: number, f: any, i: number) =>
        Math.abs(f.start - m3u8Time) < Math.abs(fragments[best].start - m3u8Time) ? i : best, 0);
    }

    // Scan forward, accumulating remaining ad duration (in M3U8 seconds = real seconds)
    let skipDuration = 0;
    for (let i = currentFragIdx; i < fragments.length; i++) {
      const frag = fragments[i];
      if (!isAdFrag(frag)) break; // hit movie again - stop
      if (i === currentFragIdx) {
        const elapsed = Math.max(0, m3u8Time - frag.start);
        skipDuration += frag.duration - elapsed;
      } else {
        skipDuration += frag.duration;
      }
    }

    if (skipDuration <= 0) {
      console.warn('[Player] Skip: could not compute skip duration, fallback +30s');
      skipDuration = 30;
    }

    const target = video.currentTime + skipDuration + 0.1;


    const wasPlaying = !video.paused;
    video.pause();
    const onSeeked = () => {
      if (wasPlaying) video.play().catch(err => console.warn('[Player] Auto-play after skip blocked:', err));
      video.removeEventListener('seeked', onSeeked);
    };
    video.addEventListener('seeked', onSeeked);

    video.currentTime = target;
    setCurrentTime(target);
    currentFragIsAdRef.current = false;
    setIsAdActive(false);
    setCurrentAdEnd(null);
  }, []);

  return { handleSkipAd };
}
