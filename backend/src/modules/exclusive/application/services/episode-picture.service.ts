import { Injectable } from '@nestjs/common';
import { setTimeout as wait } from 'timers/promises';
import { ImageService } from '@/modules/image/application';

/** A page never waits longer than this for a picture. The copy goes on, so the next visit has it. */
const PATIENCE_MS = 1500;
const RETRY_AFTER_MS = 10 * 60_000;
const CMS_FILE = /\/assets\/([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})$/i;

/** Our own copies of the pictures of CMS episodes. The CMS address never reaches a client: that one may be off. */
@Injectable()
export class EpisodePictureService {
  private readonly copies = new Map<string, Promise<string | null>>();

  constructor(private readonly images: ImageService) {}

  /** The path of our copy, or null when there is no picture (yet). */
  async pathOf(cmsUrl: string | null | undefined): Promise<string | null> {
    // Named after the CMS file: another picture is another file, so a copy never goes stale.
    const file = CMS_FILE.exec(cmsUrl ?? '')?.[1].toLowerCase();
    if (!cmsUrl || !file) return null;
    let copy = this.copies.get(file);
    if (!copy) {
      copy = this.images.rehostToKey(cmsUrl, `movies/episode/${file}.webp`);
      this.copies.set(file, copy);
      void copy.then((path) => {
        if (!path) setTimeout(() => this.copies.delete(file), RETRY_AFTER_MS).unref();
      });
    }
    return Promise.race([copy, wait(PATIENCE_MS, null, { ref: false })]);
  }
}
