import React, { useState, useRef, useEffect, useMemo } from 'react';
import { X, Search, ChevronDown, Upload, ArrowRightLeft } from 'lucide-react';
import { parseSRT, SubtitleCue, formatTime, findCueByTime } from '@/shared/lib/subtitle-utils';

interface BilingualTimelineSidebarProps {
  isOpen: boolean;
  onClose: () => void;
  currentTime: number;
  adOffset: number;
  isAdActive?: boolean;
  onSeek: (time: number) => void;
  dbSubtitles?: any[];
}

const CueItem = React.memo(({ cue, isActive, onClick, activeCueRef }: any) => {
  return (
    <div 
      ref={isActive ? activeCueRef : null}
      className={`relative cursor-pointer group transition-opacity ${isActive ? 'opacity-100' : 'opacity-50 hover:opacity-100'}`}
      onClick={() => onClick(cue.start)}
    >
      <div className={`absolute -left-[21px] top-1.5 w-2 h-2 rounded-full border-2 bg-[#141416] transition-colors ${isActive ? 'border-white' : 'border-zinc-700 group-hover:border-zinc-500'}`} />
      <div className={`text-[10px] font-bold px-1.5 py-0.5 rounded mb-1.5 inline-block border ${isActive ? 'bg-transparent text-white border-white' : 'bg-white/5 text-zinc-400 border-transparent'}`}>
        {formatTime(cue.start)} &rarr; {formatTime(cue.end)}
      </div>
      
      <div className="text-[15px] font-bold text-white leading-relaxed mb-0.5">
        {cue.text}
      </div>
      {cue.secondaryText && (
        <div className="text-[13px] italic text-[#FFD700] leading-relaxed mt-1 border-t border-white/5 pt-1">
          {cue.secondaryText}
        </div>
      )}
    </div>
  );
});
CueItem.displayName = 'CueItem';

const CueItemSkeleton = () => {
  return (
    <div className="relative animate-pulse space-y-2">
      <div className="absolute -left-[21px] top-1.5 w-2 h-2 rounded-full bg-zinc-800" />
      <div className="h-4 bg-white/10 rounded w-20" />
      <div className="h-5 bg-white/10 rounded w-3/4" />
      <div className="h-4 bg-white/5 rounded w-1/2 pt-1 border-t border-white/5" />
    </div>
  );
};

const CustomSelect = ({ value, onChange, onUpload, dbSubtitles = [] }: { value: string, onChange: (v: string) => void, onUpload: () => void, dbSubtitles?: any[] }) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const options = [
    { value: 'off', label: 'Tắt' },
    ...dbSubtitles.map(sub => ({ value: sub.id, label: sub.label || sub.language })),
    ...(value === 'upload' ? [{ value: 'upload', label: 'Tệp tải lên' }] : []),
    { value: 'upload_new', label: '+ Upload sub' }
  ];

  const selectedOption = options.find(o => o.value === value) || options[0];

  return (
    <div className="relative" ref={dropdownRef}>
      <div 
        onClick={() => setIsOpen(!isOpen)}
        className="w-full bg-white/5 backdrop-blur-sm border border-white rounded-md py-1.5 pl-3 pr-8 text-xs text-white cursor-pointer flex items-center justify-between transition-all hover:bg-white/10"
      >
        <span className="truncate">{selectedOption.label}</span>
        <ChevronDown size={14} className={`absolute right-2 top-1/2 -translate-y-1/2 text-white transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </div>
      
      {isOpen && (
        <div className="absolute top-full left-0 right-0 mt-1 bg-white/10 backdrop-blur-md border border-white rounded-md overflow-hidden z-50">
          {options.map((option) => {
            if (option.value === 'upload') return null; // Hide the active uploaded state from dropdown choices
            return (
              <div
                key={option.value}
                onClick={() => {
                  if (option.value === 'upload_new') {
                    onUpload();
                  } else {
                    onChange(option.value);
                  }
                  setIsOpen(false);
                }}
                className={`px-3 py-2 text-xs text-white cursor-pointer hover:bg-white/20 transition-colors ${value === option.value ? 'bg-white/10 font-bold' : ''}`}
              >
                {option.label}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export function BilingualTimelineSidebar({
  isOpen,
  onClose,
  currentTime,
  adOffset,
  isAdActive,
  onSeek,
  dbSubtitles = [],
}: BilingualTimelineSidebarProps) {
  const [sidebarPrimarySubCues, setSidebarPrimarySubCues] = useState<SubtitleCue[]>([]);
  const [sidebarSecondarySubCues, setSidebarSecondarySubCues] = useState<SubtitleCue[]>([]);
  const [primaryStatus, setPrimaryStatus] = useState<string>('off');
  const [secondaryStatus, setSecondaryStatus] = useState<string>('off');
  const [searchQuery, setSearchQuery] = useState('');
  const [autoScroll, setAutoScroll] = useState(true);
  const [isLoadingPrimary, setIsLoadingPrimary] = useState(false);
  const [isLoadingSecondary, setIsLoadingSecondary] = useState(false);
  const [hasAutoSelected, setHasAutoSelected] = useState(false);

  const primaryInputRef = useRef<HTMLInputElement>(null);
  const secondaryInputRef = useRef<HTMLInputElement>(null);
  const activeCueRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) {
      if (!hasAutoSelected && dbSubtitles && dbSubtitles.length > 0) {
        setPrimaryStatus(prev => prev === 'off' ? dbSubtitles[0].id : prev);
        setSecondaryStatus(prev => prev === 'off' ? (dbSubtitles.length > 1 ? dbSubtitles[1].id : dbSubtitles[0].id) : prev);
        setHasAutoSelected(true);
      }
    } else {
      setHasAutoSelected(false);
    }
  }, [isOpen, dbSubtitles, hasAutoSelected]);

  useEffect(() => {
    if (primaryStatus === 'off' || primaryStatus === 'upload') {
      setSidebarPrimarySubCues([]);
      return;
    }
    const sub = dbSubtitles.find(s => s.id === primaryStatus);
    if (sub && sub.id) {
      setIsLoadingPrimary(true);
      const proxyUrl = `/api/v1/subtitles/proxy/${sub.id}`;
      fetch(proxyUrl)
        .then(res => res.text())
        .then(text => {
          setSidebarPrimarySubCues(parseSRT(text));
          setIsLoadingPrimary(false);
        })
        .catch(err => {
          console.error('Failed to load primary subtitle', err);
          setIsLoadingPrimary(false);
        });
    }
  }, [primaryStatus, dbSubtitles]);

  useEffect(() => {
    if (secondaryStatus === 'off' || secondaryStatus === 'upload') {
      setSidebarSecondarySubCues([]);
      return;
    }
    const sub = dbSubtitles.find(s => s.id === secondaryStatus);
    if (sub && sub.id) {
      setIsLoadingSecondary(true);
      const proxyUrl = `/api/v1/subtitles/proxy/${sub.id}`;
      fetch(proxyUrl)
        .then(res => res.text())
        .then(text => {
          setSidebarSecondarySubCues(parseSRT(text));
          setIsLoadingSecondary(false);
        })
        .catch(err => {
          console.error('Failed to load secondary subtitle', err);
          setIsLoadingSecondary(false);
        });
    }
  }, [secondaryStatus, dbSubtitles]);

  // Merge primary and secondary cues
  const combinedCues = useMemo(() => {
    if (primaryStatus === 'off' && secondaryStatus === 'off') return [];
    
    let baseCues = primaryStatus !== 'off' ? sidebarPrimarySubCues : [];
    let overlayCues = secondaryStatus !== 'off' ? sidebarSecondarySubCues : [];

    if (primaryStatus === 'off' && secondaryStatus !== 'off') {
      baseCues = sidebarSecondarySubCues;
      overlayCues = [];
    }

    if (overlayCues.length === 0) return baseCues;

    // Merge logic: for each base cue, find overlapping overlay cues
    return baseCues.map(base => {
      const overlapping = overlayCues.filter(ov => 
        (ov.start >= base.start && ov.start <= base.end) || 
        (ov.end >= base.start && ov.end <= base.end) ||
        (ov.start <= base.start && ov.end >= base.end)
      );
      
      const overlayText = overlapping.map(o => o.text.replace(/\n/g, ' ')).join('\n');
      return {
        ...base,
        secondaryText: overlayText || undefined
      };
    });
  }, [sidebarPrimarySubCues, sidebarSecondarySubCues, primaryStatus, secondaryStatus]);

  // Filter by search query
  const displayCues = useMemo(() => {
    if (!searchQuery) return combinedCues;
    const lowerQuery = searchQuery.toLowerCase();
    return combinedCues.filter(c => c.text.toLowerCase().includes(lowerQuery));
  }, [combinedCues, searchQuery]);

  // Calculate active cue
  const realContentTime = currentTime - adOffset;
  const activeCue = isAdActive ? undefined : findCueByTime(displayCues, realContentTime);
  const activeCueStart = activeCue ? activeCue.start : -1;

  // Auto scroll
  useEffect(() => {
    if (isOpen && autoScroll && activeCueRef.current && scrollContainerRef.current && !isAdActive) {
      const container = scrollContainerRef.current;
      const element = activeCueRef.current;
      const containerRect = container.getBoundingClientRect();
      const elementRect = element.getBoundingClientRect();
      const relativeTop = elementRect.top - containerRect.top;
      const scrollPosition = container.scrollTop + relativeTop - containerRect.height / 2 + elementRect.height / 2;
      container.scrollTo({ top: scrollPosition, behavior: 'smooth' });
    }
  }, [activeCueStart, autoScroll, isOpen, isAdActive]);

  const handleFileUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
    setCues: (cues: SubtitleCue[]) => void,
    setStatus: (status: 'off' | 'upload') => void
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = ev.target?.result as string;
      const cues = parseSRT(text);
      setCues(cues);
      setStatus('upload');
    };
    reader.readAsText(file, 'UTF-8');
    e.target.value = '';
  };

  const handleSwap = () => {
    const tempStatus = primaryStatus;
    setPrimaryStatus(secondaryStatus);
    setSecondaryStatus(tempStatus);

    const tempCues = sidebarPrimarySubCues;
    setSidebarPrimarySubCues(sidebarSecondarySubCues);
    setSidebarSecondarySubCues(tempCues);
  };

  if (!isOpen) return null;

  return (
    <div className="w-full md:w-[420px] bg-transparent md:bg-black/60 md:backdrop-blur-xl border-0 md:border md:border-white/5 md:rounded-md md:shadow-2xl flex flex-col flex-shrink-0 h-full md:absolute md:right-0 md:top-0 md:bottom-0 md:z-20">
      <div className="p-4 border-b border-white/5 flex items-center justify-between">
        <h3 className="font-bold text-white text-sm">Timeline Song Ngữ</h3>
        <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-full transition-colors text-white">
          <X size={18} />
        </button>
      </div>

      <div className="p-4 border-b border-white/5 space-y-3">
        <div className="relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none z-10" />
          <input
            type="text"
            placeholder="Tìm kiếm phụ đề..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-white/5 backdrop-blur-sm border border-white rounded-md py-2 pl-9 pr-4 text-sm text-white placeholder-zinc-400 focus:outline-none focus:bg-white/10 transition-colors"
          />
        </div>

        <div className="flex items-end gap-2">
          <div className="flex-1 space-y-1">
            <label className="text-[11px] font-bold text-zinc-500 uppercase tracking-wider">Phụ đề chính</label>
            <div className="relative">
              <CustomSelect
                value={primaryStatus}
                onChange={(val) => setPrimaryStatus(val as any)}
                onUpload={() => primaryInputRef.current?.click()}
                dbSubtitles={dbSubtitles}
              />
              <input type="file" ref={primaryInputRef} accept=".vtt,.srt" className="hidden" onChange={(e) => handleFileUpload(e, setSidebarPrimarySubCues, setPrimaryStatus)} />
            </div>
          </div>

          <button 
            onClick={handleSwap}
            className="w-7 h-7 mb-[2px] bg-white/5 hover:bg-white/10 rounded-full flex items-center justify-center text-zinc-400 hover:text-white transition-colors shrink-0"
            title="Đảo ngược vị trí"
          >
            <ArrowRightLeft size={14} />
          </button>

          <div className="flex-1 space-y-1">
            <label className="text-[11px] font-bold text-zinc-500 uppercase tracking-wider">Song song</label>
            <div className="relative">
              <CustomSelect
                value={secondaryStatus}
                onChange={(val) => setSecondaryStatus(val as any)}
                onUpload={() => secondaryInputRef.current?.click()}
                dbSubtitles={dbSubtitles}
              />
              <input type="file" ref={secondaryInputRef} accept=".vtt,.srt" className="hidden" onChange={(e) => handleFileUpload(e, setSidebarSecondarySubCues, setSecondaryStatus)} />
            </div>
          </div>
        </div>

        <div 
          className="flex items-center justify-between mt-3 pt-3 border-t border-white/5 cursor-pointer group"
          onClick={() => setAutoScroll(!autoScroll)}
        >
          <span className="text-xs font-medium text-zinc-400 group-hover:text-zinc-300 transition-colors select-none">Tự động cuộn theo video</span>
          <button
            className={`relative inline-flex h-4 w-8 items-center rounded-full transition-colors focus:outline-none border-[1.5px] border-white bg-transparent`}
          >
            <span
              className={`inline-block h-2.5 w-2.5 transform rounded-full bg-white transition-transform ${autoScroll ? 'translate-x-[17px]' : 'translate-x-[2px]'}`}
            />
          </button>
        </div>
      </div>

      <div
        ref={scrollContainerRef}
        className="flex-1 overflow-y-auto overscroll-contain custom-scrollbar p-4 relative"
        style={{ touchAction: 'pan-y' }}
      >
        {isLoadingPrimary || isLoadingSecondary ? (
          <div className="relative pl-4 border-l border-white/5 space-y-6">
            {[...Array(5)].map((_, i) => (
              <CueItemSkeleton key={i} />
            ))}
          </div>
        ) : displayCues.length > 0 ? (
          <div className="relative pl-4 border-l border-white/5 space-y-6">
            {displayCues.map((cue, idx) => (
              <CueItem 
                key={idx} 
                cue={cue} 
                isActive={cue.start === activeCueStart} 
                onClick={onSeek} 
                activeCueRef={cue.start === activeCueStart ? activeCueRef : null} 
              />
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center h-full text-zinc-500 text-xs italic space-y-3">
            <Upload size={24} className="text-zinc-600 mb-1 opacity-50" />
            <p>Chưa có dữ liệu phụ đề.</p>
            <p className="text-center px-4 leading-relaxed">Hãy tải file lên (.srt/.vtt) vào mục Phụ đề chính hoặc Song song để bắt đầu.</p>
          </div>
        )}
      </div>
    </div>
  );
}
