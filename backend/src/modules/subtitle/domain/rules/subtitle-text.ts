import { AppError } from '@/shared/domain';

export interface SubtitleText {
  text: string;
  type: 'srt' | 'vtt';
}

/** "00:01:02,500 --> 00:01:04,000", with or without hours, in both formats. */
const CUE = /^(\d{1,3}:)?\d{1,2}:\d{2}[.,]\d{1,3}\s*-->\s*(\d{1,3}:)?\d{1,2}:\d{2}[.,]\d{1,3}/m;

const invalid = () =>
  new AppError(400, 'SUBTITLE_INVALID', 'Tệp phụ đề phải là văn bản SRT hoặc WebVTT dùng bảng mã UTF-8');

/** What a file really is, by its content. Its name and Content-Type come from the client and mean nothing. */
export function readSubtitle(data: Buffer): SubtitleText {
  const text = decode(data).replace(/\r\n?/g, '\n');
  if (text.includes('\0') || !CUE.test(text)) throw invalid();
  return { text, type: /^WEBVTT(\s|$)/.test(text) ? 'vtt' : 'srt' };
}

/** Windows editors save "Unicode" as UTF-16 with a mark at the start. Such a mark is not part of the text. */
function decode(data: Buffer): string {
  const encoding = data[0] === 0xff && data[1] === 0xfe ? 'utf-16le' : 'utf-8';
  try {
    return new TextDecoder(encoding, { fatal: true }).decode(data);
  } catch {
    throw invalid();
  }
}
