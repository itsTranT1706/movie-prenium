import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { ObjectStoragePort } from '@/shared/ports';

/** Backblaze B2 through its S3 API. */
@Injectable()
export class B2Service implements ObjectStoragePort {
  private readonly s3: S3Client;
  private readonly bucket: string;
  private readonly publicUrl: string;

  constructor(config: ConfigService) {
    const read = (key: string, fallback = '') => config.get<string>(key) || fallback;
    this.bucket = read('B2_BUCKET', 'phephim');
    this.publicUrl = read('B2_PUBLIC_URL', `https://${this.bucket}.s3.us-west-004.backblazeb2.com`).replace(/\/+$/, '');
    this.s3 = new S3Client({
      endpoint: read('B2_ENDPOINT', 'https://s3.us-west-004.backblazeb2.com'),
      region: read('B2_REGION', 'us-west-004'),
      credentials: { accessKeyId: read('B2_ACCESS_KEY_ID'), secretAccessKey: read('B2_SECRET_ACCESS_KEY') },
      forcePathStyle: true,
    });
  }

  async put(Key: string, Body: Buffer | string, ContentType: string): Promise<string> {
    await this.s3.send(new PutObjectCommand({ Bucket: this.bucket, Key, Body, ContentType }));
    return `${this.publicUrl}/${Key}`;
  }

  async exists(Key: string): Promise<boolean> {
    try {
      await this.s3.send(new HeadObjectCommand({ Bucket: this.bucket, Key }));
      return true;
    } catch {
      return false;
    }
  }

  async readText(Key: string): Promise<string> {
    const { Body } = await this.s3.send(new GetObjectCommand({ Bucket: this.bucket, Key }));
    return Body!.transformToString('utf-8');
  }

  async delete(Key: string): Promise<void> {
    await this.s3.send(new DeleteObjectCommand({ Bucket: this.bucket, Key }));
  }

  keyOf(url: string): string | null {
    if (!URL.canParse(url)) return null;
    // The path is percent-encoded ("Colony%202026.srt"), but keys are stored raw ("Colony 2026.srt").
    const path = new URL(this.isOurs(url) ? url.slice(this.publicUrl.length) : url, 'https://x').pathname.slice(1);
    try {
      return decodeURIComponent(path);
    } catch {
      return path;
    }
  }

  /** Our public address may have a path of its own, which is not part of any key. */
  private isOurs(url: string): boolean {
    return url.startsWith(`${this.publicUrl}/`);
  }
}
