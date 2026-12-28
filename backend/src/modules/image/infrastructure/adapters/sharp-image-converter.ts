import sharp from 'sharp';
import { Injectable } from '@nestjs/common';
import { AppError } from '@/shared/domain';
import { ImageConverterPort } from '../../domain';

// libvips can open dozens of formats (SVG, PDF, TIFF...). Each decoder is attack surface, so only four stay on.
sharp.block({ operation: ['VipsForeignLoad'] });
sharp.unblock({
  operation: [
    'VipsForeignLoadJpegBuffer',
    'VipsForeignLoadPngBuffer',
    'VipsForeignLoadWebpBuffer',
    'VipsForeignLoadNsgifBuffer',
  ],
});

/** A small file can decode to a huge bitmap; 50 MP covers phone cameras. */
export const MAX_PIXELS = 50_000_000;

export type ImageType = 'jpeg' | 'png' | 'webp' | 'gif';

const startsWith = (data: Buffer, bytes: number[], at = 0) => bytes.every((byte, i) => data[at + i] === byte);

/** The type a file really is, read from its first bytes. The name and Content-Type come from the client and mean nothing. */
export function detectImageType(data: Buffer): ImageType | null {
  if (startsWith(data, [0xff, 0xd8, 0xff])) return 'jpeg';
  if (startsWith(data, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return 'png';
  if (/^GIF8[79]a/.test(data.toString('latin1', 0, 6))) return 'gif';
  if (data.toString('latin1', 0, 4) === 'RIFF' && data.toString('latin1', 8, 12) === 'WEBP') return 'webp';
  return null;
}

const invalidImage = () =>
  new AppError(400, 'IMAGE_INVALID', 'Tệp không phải là ảnh hợp lệ (JPEG, PNG, WebP hoặc GIF)');

@Injectable()
export class SharpImageConverter implements ImageConverterPort {
  async toCleanWebp(data: Buffer): Promise<Buffer> {
    if (!detectImageType(data)) throw invalidImage();
    try {
      return await sharp(data, { limitInputPixels: MAX_PIXELS, failOn: 'error' })
        // Applies the EXIF rotation to the pixels before the EXIF block is dropped.
        .rotate()
        .webp({ quality: 80, effort: 4 })
        .toBuffer();
    } catch {
      throw invalidImage();
    }
  }
}
