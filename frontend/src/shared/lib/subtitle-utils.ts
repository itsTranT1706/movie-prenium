export const formatTime = (seconds: number) => {
  if (isNaN(seconds)) return '00:00';
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);
  const pad = (num: number) => String(num).padStart(2, '0');
  if (hrs > 0) return `${hrs}:${pad(mins)}:${pad(secs)}`;
  return `${pad(mins)}:${pad(secs)}`;
};

// Parse seconds from SRT/VTT time string: 00:01:23,456 or 00:01:23.456
export const parseTime = (t: string): number => {
  const clean = t.trim().replace(',', '.');
  const parts = clean.split(':');
  if (parts.length === 3) {
    return parseFloat(parts[0]) * 3600 + parseFloat(parts[1]) * 60 + parseFloat(parts[2]);
  }
  if (parts.length === 2) {
    return parseFloat(parts[0]) * 60 + parseFloat(parts[1]);
  }
  return 0;
};

export interface SubtitleCue {
  start: number;
  end: number;
  text: string;
  secondaryText?: string;
}

export const parseSRT = (text: string): SubtitleCue[] => {
  const cues: SubtitleCue[] = [];
  const normalized = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const lines = normalized.split('\n');
  
  let currentCue: { start: number; end: number; textLines: string[] } | null = null;
  // Matches H:MM:SS,MMM or MM:SS.MMM (allows single digit for hours/minutes)
  const timecodeRegex = /((?:\d+:)?\d+:\d+(?:[,.]\d+)?)\s*-->\s*((?:\d+:)?\d+:\d+(?:[,.]\d+)?)/;
  
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const match = line.match(timecodeRegex);
    
    if (match) {
      if (currentCue) {
        let textArr = currentCue.textLines;
        // Remove the SRT sequence number if it got sucked into the text
        if (textArr.length > 0 && /^\d+$/.test(textArr[textArr.length - 1].trim())) {
          textArr.pop(); 
        }
        cues.push({
          start: currentCue.start,
          end: currentCue.end,
          text: textArr.join('\n').trim()
        });
      }
      
      currentCue = {
        start: parseTime(match[1]),
        end: parseTime(match[2]),
        textLines: []
      };
    } else if (currentCue) {
      if (line.trim() !== '') {
         currentCue.textLines.push(line);
      }
    }
  }
  
  if (currentCue) {
    let textArr = currentCue.textLines;
    if (textArr.length > 0 && /^\d+$/.test(textArr[textArr.length - 1].trim())) {
      textArr.pop(); 
    }
    cues.push({
      start: currentCue.start,
      end: currentCue.end,
      text: textArr.join('\n').trim()
    });
  }
  
  return cues;
};

// Binary search to find the active subtitle cue efficiently
export const findCueByTime = (cues: SubtitleCue[], time: number): SubtitleCue | undefined => {
  let left = 0;
  let right = cues.length - 1;
  let result = undefined;

  while (left <= right) {
    const mid = Math.floor((left + right) / 2);
    const cue = cues[mid];

    if (time >= cue.start && time <= cue.end) {
      return cue;
    } else if (time < cue.start) {
      right = mid - 1;
    } else {
      left = mid + 1;
    }
  }

  return result;
};
