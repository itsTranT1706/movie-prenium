import { useState, useEffect, useMemo, useRef } from 'react';
import { fetchSubtitleText } from '@/shared/lib/api/subtitle-text';
import { DEFAULT_SUBTITLE_STYLE, readSubtitleStyle, saveSubtitleStyle } from '../../../lib/subtitle-style';
import { readSubtitleChoice, saveSubtitleChoice, subtitleToShow, type SubtitleChoice, type SubtitleOption } from '../../../lib/subtitle-choice';
import { parseSRT, findCueByTime } from '@/shared/lib/subtitle-utils';

type Cue = { start: number; end: number; text: string };

interface UseSubtitleStateProps {
  episodeId: string;
  movieTime: number;
  isAdActive: boolean;
  dbSubtitles?: SubtitleOption[];
  setIsSettingsOpen: (open: boolean) => void;
}

export const useSubtitleState = ({
  episodeId,
  movieTime,
  isAdActive,
  dbSubtitles = [],
  setIsSettingsOpen
}: UseSubtitleStateProps) => {
  const [choice, setChoice] = useState<SubtitleChoice | null>(null);
  /** A file of the viewer's own, for the episode it was opened on. */
  const [localFile, setLocalFile] = useState<{ episodeId: string; cues: Cue[] } | null>(null);
  const localCues = localFile?.episodeId === episodeId ? localFile.cues : null;
  const subtitleStatus = localCues ? 'local' : subtitleToShow(dbSubtitles, choice);
  const [subColor, setSubColor] = useState(DEFAULT_SUBTITLE_STYLE.subColor);
  const [subBgOpacity, setSubBgOpacity] = useState(DEFAULT_SUBTITLE_STYLE.subBgOpacity);
  const [subSize, setSubSize] = useState(DEFAULT_SUBTITLE_STYLE.subSize);
  const [subPosition, setSubPosition] = useState(DEFAULT_SUBTITLE_STYLE.subPosition);
  const [subEdge, setSubEdge] = useState(DEFAULT_SUBTITLE_STYLE.subEdge);
  
  const [localSubtitleUrl, setLocalSubtitleUrl] = useState<string | null>(null);
  const [loaded, setLoaded] = useState<{ id: string; cues: Cue[] } | null>(null);
  const subtitleCues = useMemo(
    () => localCues ?? (loaded?.id === subtitleStatus ? loaded.cues : []),
    [localCues, loaded, subtitleStatus],
  );
  const [currentSubtitleText, setCurrentSubtitleText] = useState<string>('');
  const [isLoadingSubtitle, setIsLoadingSubtitle] = useState<boolean>(false);
  const subtitleCacheRef = useRef<Map<string, Cue[]>>(new Map());
  const subtitleInputRef = useRef<HTMLInputElement>(null);

  // Load from local storage
  useEffect(() => {
    setChoice(readSubtitleChoice(localStorage));

    const style = readSubtitleStyle(localStorage);
    setSubColor(style.subColor);
    setSubBgOpacity(style.subBgOpacity);
    setSubSize(style.subSize);
    setSubPosition(style.subPosition);
    setSubEdge(style.subEdge);
  }, []);

  const setSubtitleStatus = (id: string) => {
    const sub = dbSubtitles.find((s) => s.id === id);
    if (id !== 'off' && !sub) return;
    const next: SubtitleChoice = sub?.language ?? 'off';
    setLocalFile(null);
    setChoice(next);
    saveSubtitleChoice(localStorage, next);
  };

  useEffect(() => {
    saveSubtitleStyle(localStorage, { subColor, subBgOpacity, subSize, subPosition, subEdge });
  }, [subColor, subBgOpacity, subSize, subPosition, subEdge]);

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
      setLocalFile({ episodeId, cues: parseSRT(text) });
    };
    reader.readAsText(file, 'UTF-8');

    e.target.value = '';
    setIsSettingsOpen(false);
  };

  // Load the text of the chosen subtitle
  useEffect(() => {
    if (subtitleStatus === 'off' || subtitleStatus === 'local') return;
    const cached = subtitleCacheRef.current.get(subtitleStatus);
    if (cached) {
      setLoaded({ id: subtitleStatus, cues: cached });
      return;
    }

    let isCurrent = true;
    setIsLoadingSubtitle(true);
    fetchSubtitleText(subtitleStatus)
      .then(text => {
        const cues = parseSRT(text);
        subtitleCacheRef.current.set(subtitleStatus, cues);
        if (isCurrent) setLoaded({ id: subtitleStatus, cues });
      })
      .catch(err => console.error('Failed to load subtitle', err))
      .finally(() => { if (isCurrent) setIsLoadingSubtitle(false); });
    return () => {
      isCurrent = false;
      setIsLoadingSubtitle(false);
    };
  }, [subtitleStatus]);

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
    subEdge,
    setSubEdge,
    localSubtitleUrl,
    currentSubtitleText,
    isLoadingSubtitle,
    subtitleInputRef,
    handleLocalSubtitleUpload
  };
};
