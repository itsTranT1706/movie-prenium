import { Inject, Injectable, Logger } from '@nestjs/common';
import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
  HeadObjectCommand,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { B2_PROVIDER } from './b2.provider';

@Injectable()
export class B2Service {
  private readonly logger = new Logger(B2Service.name);

  constructor(@Inject(B2_PROVIDER) private readonly s3: S3Client) {}

  private get bucket(): string {
    return process.env.B2_BUCKET || 'phephim';
  }

  private get publicUrl(): string {
    return process.env.B2_PUBLIC_URL || `https://${this.bucket}.s3.us-west-004.backblazeb2.com`;
  }

  async uploadFile(
    key: string,
    body: Buffer | Uint8Array | string,
    contentType: string,
  ): Promise<string> {
    await this.s3.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: key,
        Body: body,
        ContentType: contentType,
      }),
    );
    return `${this.publicUrl}/${key}`;
  }

  async deleteFile(key: string): Promise<void> {
    await this.s3.send(
      new DeleteObjectCommand({
        Bucket: this.bucket,
        Key: key,
      }),
    );
  }

  async headExists(key: string): Promise<boolean> {
    try {
      await this.s3.send(
        new HeadObjectCommand({
          Bucket: this.bucket,
          Key: key,
        }),
      );
      return true;
    } catch {
      return false;
    }
  }

  async getSignedUrl(
    key: string,
    expiresInSeconds: number = 7200,
  ): Promise<string> {
    return getSignedUrl(
      this.s3,
      new GetObjectCommand({
        Bucket: this.bucket,
        Key: key,
      }),
      { expiresIn: expiresInSeconds },
    );
  }

  async fetchFileContent(key: string): Promise<string> {
    const response = await this.s3.send(
      new GetObjectCommand({
        Bucket: this.bucket,
        Key: key,
      }),
    );
    return await response.Body!.transformToString('utf-8');
  }

  extractKeyFromUrl(url: string): string | null {
    try {
      const urlObj = new URL(url);
      // pathname is percent-encoded ("Colony%202026.srt"), but object keys are stored raw ("Colony 2026.srt").
      const path = urlObj.pathname.replace(/^\//, '');
      try {
        return decodeURIComponent(path);
      } catch {
        return path;
      }
    } catch {
      const match = url.match(/\/file\/([^/]+\/.+)/);
      return match ? match[1] : null;
    }
  }
}
