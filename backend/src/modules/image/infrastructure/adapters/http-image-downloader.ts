import { Injectable } from '@nestjs/common';
import { ImageDownloaderPort } from '../../domain';

const TIMEOUT_MS = 30_000;
const MAX_BYTES = 25 * 1024 * 1024;

@Injectable()
export class HttpImageDownloader implements ImageDownloaderPort {
  async download(url: string): Promise<Buffer> {
    const res = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (!res.ok || !res.body) throw new Error(`status ${res.status}`);
    if (!(res.headers.get('content-type') ?? '').startsWith('image/')) throw new Error('not an image');
    const chunks: Uint8Array[] = [];
    let size = 0;
    for await (const chunk of res.body as unknown as AsyncIterable<Uint8Array>) {
      size += chunk.length;
      if (size > MAX_BYTES) throw new Error('too large');
      chunks.push(chunk);
    }
    return Buffer.concat(chunks);
  }
}
