export interface ImageDownloaderPort {
  /** Throws when the address does not answer with a picture of a reasonable size. */
  download(url: string): Promise<Buffer>;
}

export const IMAGE_DOWNLOADER = Symbol('IMAGE_DOWNLOADER');
