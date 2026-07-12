import { useState, useEffect, useRef } from 'react';
import { parseSRT, findCueByTime } from '@/shared/lib/subtitle-utils';

interface UseSubtitleStateProps {
  movieTime: number;
  isAdActive: boolean;
  dbSubtitles?: any[];
  setIsSettingsOpen: (open: boolean) => void;
}

export const useSubtitleState = ({
  movieTime,
  isAdActive,
  dbSubtitles = [],
  setIsSettingsOpen
}: UseSubtitleStateProps) => {
  const [subtitleStatus, setSubtitleStatus] = useState<string>('off');
  const [subColor, setSubColor] = useState<string>('white');
  const [subBgOpacity, setSubBgOpacity] = useState<number>(65);
  const [subSize, setSubSize] = useState<number>(24);
  const [subPosition, setSubPosition] = useState<number>(5);
  const [subFont, setSubFont] = useState<string>('sans-serif');
  const [subEdge, setSubEdge] = useState<string>('shadow');
  
  const [localSubtitleUrl, setLocalSubtitleUrl] = useState<string | null>(null);
  const [subtitleCues, setSubtitleCues] = useState<{ start: number; end: number; text: string }[]>([]);
  const [currentSubtitleText, setCurrentSubtitleText] = useState<string>('');
  const [isLoadingSubtitle, setIsLoadingSubtitle] = useState<boolean>(false);
  const subtitleCacheRef = useRef<Map<string, { start: number; end: number; text: string }[]>>(new Map());
  const subtitleInputRef = useRef<HTMLInputElement>(null);

  // Load from local storage
  useEffect(() => {
    const savedSubStatus = localStorage.getItem('phephim_subtitle_status');
    if (savedSubStatus) setSubtitleStatus(savedSubStatus);

    const savedStyles = localStorage.getItem('phephim_subtitle_styles');
    if (savedStyles) {
      try {
        const styles = JSON.parse(savedStyles);
        const styleSetters: Record<string, (val: any) => void> = {
          subColor: setSubColor,
          subBgOpacity: setSubBgOpacity,
          subSize: setSubSize,
          subPosition: setSubPosition,
          subFont: setSubFont,
          subEdge: setSubEdge,
        };

        Object.entries(styles).forEach(([key, value]) => {
          if (value !== undefined && styleSetters[key]) {
            styleSetters[key](value);
          }
        });
      } catch (e) {
        console.error('Error parsing saved subtitle styles', e);
      }
    }
  }, []);

  // Save to local storage
  useEffect(() => {
    localStorage.setItem('phephim_subtitle_status', subtitleStatus);
  }, [subtitleStatus]);

  useEffect(() => {
    const styles = {
      subColor,
      subBgOpacity,
      subSize,
      subPosition,
      subFont,
      subEdge,
    };
    localStorage.setItem('phephim_subtitle_styles', JSON.stringify(styles));
  }, [subColor, subBgOpacity, subSize, subPosition, subFont, subEdge]);

  // Handle local subtitle upload
  const handleLocalSubtitleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (localSubtitleUrl) {
      URL.revokeObjectURL(localSubtitleUrl);
      setLocalSubtitleUrl(null);
    }

    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = ev.target?.result as string;
      const cues = parseSRT(text);
      setSubtitleCues(cues);
      setSubtitleStatus('local');
    };
    reader.readAsText(file, 'UTF-8');

    e.target.value = '';
    setIsSettingsOpen(false);
  };

  // Preload and fetch subtitles
  useEffect(() => {
    const defaultSub = dbSubtitles.find(s => s.isDefault);
    if (defaultSub?.id && !subtitleCacheRef.current.has(defaultSub.id)) {
      const proxyUrl = `/api/v1/subtitles/proxy/${defaultSub.id}`;
      fetch(proxyUrl)
        .then(res => res.text())
        .then(text => {
          const cues = parseSRT(text);
          subtitleCacheRef.current.set(defaultSub.id, cues);
        })
        .catch(err => console.error('Failed to preload default subtitle', err));
    }

    if (subtitleStatus === 'off' || subtitleStatus === 'local' || subtitleStatus === 'vi' || subtitleStatus === 'en') return;
    const sub = dbSubtitles.find(s => s.id === subtitleStatus);
    if (!sub || !sub.id) return;

    if (subtitleCacheRef.current.has(sub.id)) {
      setSubtitleCues(subtitleCacheRef.current.get(sub.id)!);
      return;
    }

    const proxyUrl = `/api/v1/subtitles/proxy/${sub.id}`;
    setIsLoadingSubtitle(true);
    fetch(proxyUrl)
      .then(res => res.text())
      .then(text => {
        const cues = parseSRT(text);
        setSubtitleCues(cues);
        subtitleCacheRef.current.set(sub.id, cues);
      })
      .catch(err => console.error('Failed to load subtitle', err))
      .finally(() => setIsLoadingSubtitle(false));
  }, [subtitleStatus, dbSubtitles]);

  // Update displayed subtitle text
  useEffect(() => {
    if (subtitleStatus === 'off' || subtitleCues.length === 0 || isAdActive) {
      setCurrentSubtitleText('');
      return;
    }
    
    const cue = findCueByTime(subtitleCues, movieTime);
    setCurrentSubtitleText(cue ? cue.text : '');
  }, [movieTime, subtitleCues, subtitleStatus, isAdActive]);

  return {
    subtitleStatus,
    setSubtitleStatus,
    subColor,
    setSubColor,
    subBgOpacity,
    setSubBgOpacity,
    subSize,
    setSubSize,
    subPosition,
    setSubPosition,
    subFont,
    setSubFont,
    subEdge,
    setSubEdge,
    localSubtitleUrl,
    currentSubtitleText,
    isLoadingSubtitle,
    subtitleInputRef,
    handleLocalSubtitleUpload
  };
};
