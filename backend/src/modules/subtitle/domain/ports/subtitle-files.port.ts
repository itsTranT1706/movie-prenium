/** The files behind the subtitles: on our storage, or for old ones still at Cloudinary. */
export interface SubtitleFilesPort {
  /** Returns the address to store. The name of the file is ours. */
  save(movieId: string, text: string, type: 'srt' | 'vtt'): Promise<string>;
  read(url: string): Promise<string>;
  /** Never throws: a file left behind is no reason to keep a subtitle. */
  delete(url: string): Promise<void>;
}

export const SUBTITLE_FILES = Symbol('SUBTITLE_FILES');
