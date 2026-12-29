import { useState, useEffect, useRef } from 'react';
import { fetchSubtitleText } from '@/shared/lib/api/subtitle-text';
import { DEFAULT_SUBTITLE_STYLE, readSubtitleStyle, saveSubtitleStyle } from '../../../lib/subtitle-style';
import {
  readSecondChoice, readSubtitleChoice, saveSecondChoice, saveSubtitleChoice, secondToShow, subtitleToShow,
  type SubtitleChoice, type SubtitleOption,
} from '../../../lib/subtitle-choice';
import { parseSRT, findCueByTime } from '@/shared/lib/subtitle-utils';

type Cue = { start: number; end: number; text: string };

const NO_CUES: Cue[] = [];

/** The lines of one subtitle; none for 'off' and for the viewer's own file, which is not on the server. */
const useSubtitleCues = (id: string) => {
  const cacheRef = useRef<Map<string, Cue[]>>(new Map());
  const [loaded, setLoaded] = useState<{ id: string; cues: Cue[] } | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (id === 'off' || id === 'local') return;
    const cached = cacheRef.current.get(id);
    if (cached) {
      setLoaded({ id, cues: cached });
      return;
    }

    let isCurrent = true;
    setIsLoading(true);
    fetchSubtitleText(id)
      .then(text => {
        const cues = parseSRT(text);
        cacheRef.current.set(id, cues);
        if (isCurrent) setLoaded({ id, cues });
      })
      .catch(err => console.error('Failed to load subtitle', err))
      .finally(() => { if (isCurrent) setIsLoading(false); });
    return () => {
      isCurrent = false;
      setIsLoading(false);
    };
  }, [id]);

  return { cues: loaded?.id === id ? loaded.cues : NO_CUES, isLoading };
};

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
  const [secondChoice, setSecondChoice] = useState<SubtitleChoice | null>(null);
  const secondSubtitleStatus = secondToShow(dbSubtitles, secondChoice, subtitleStatus);
  const [subColor, setSubColor] = useState(DEFAULT_SUBTITLE_STYLE.subColor);
  const [secondSubColor, setSecondSubColor] = useState(DEFAULT_SUBTITLE_STYLE.secondSubColor);
  const [subBgOpacity, setSubBgOpacity] = useState(DEFAULT_SUBTITLE_STYLE.subBgOpacity);
  const [subSize, setSubSize] = useState(DEFAULT_SUBTITLE_STYLE.subSize);
  const [subPosition, setSubPosition] = useState(DEFAULT_SUBTITLE_STYLE.subPosition);
  const [subEdge, setSubEdge] = useState(DEFAULT_SUBTITLE_STYLE.subEdge);
  
  const [localSubtitleUrl, setLocalSubtitleUrl] = useState<string | null>(null);
  const first = useSubtitleCues(subtitleStatus);
  const second = useSubtitleCues(secondSubtitleStatus);
  const subtitleInputRef = useRef<HTMLInputElement>(null);

  // Load from local storage
  useEffect(() => {
    setChoice(readSubtitleChoice(localStorage));
    setSecondChoice(readSecondChoice(localStorage));

    const style = readSubtitleStyle(localStorage);
    setSubColor(style.subColor);
    setSecondSubColor(style.secondSubColor);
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

  const setSecondSubtitleStatus = (id: string) => {
    const next: SubtitleChoice = dbSubtitles.find((s) => s.id === id)?.language ?? 'off';
    setSecondChoice(next);
    saveSecondChoice(localStorage, next);
  };

  useEffect(() => {
    saveSubtitleStyle(localStorage, { subColor, secondSubColor, subBgOpacity, subSize, subPosition, subEdge });
  }, [subColor, secondSubColor, subBgOpacity, subSize, subPosition, subEdge]);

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

  const textAt = (cues: Cue[]) => (isAdActive ? '' : findCueByTime(cues, movieTime)?.text ?? '');

  return {
    subtitleStatus,
    setSubtitleStatus,
    secondSubtitleStatus,
    setSecondSubtitleStatus,
    subColor,
    setSubColor,
    secondSubColor,
    setSecondSubColor,
    subBgOpacity,
    setSubBgOpacity,
    subSize,
    setSubSize,
    subPosition,
    setSubPosition,
    subEdge,
    setSubEdge,
    localSubtitleUrl,
    currentSubtitleText: textAt(localCues ?? first.cues),
    secondSubtitleText: textAt(second.cues),
    isLoadingSubtitle: first.isLoading,
    subtitleInputRef,
    handleLocalSubtitleUpload
  };
};
