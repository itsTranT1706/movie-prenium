import { Inject, Injectable } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { AppError } from '@/shared/domain';
import { OBJECT_STORAGE, ObjectStoragePort } from '@/shared/ports';
import { IMAGE_CONVERTER, ImageConverterPort, resolveUploadFolder } from '../../domain';

export interface UploadImageInput {
  file: Buffer | undefined;
  /** As the client sent it. */
  folder: unknown;
  isAdmin: boolean;
}

@Injectable()
export class UploadImageUseCase {
  constructor(
    @Inject(OBJECT_STORAGE) private readonly storage: ObjectStoragePort,
    @Inject(IMAGE_CONVERTER) private readonly converter: ImageConverterPort,
  ) {}

  /** Returns the path of the stored picture. Nothing in it comes from the client but a folder from our list. */
  async execute({ file, folder: requested, isAdmin }: UploadImageInput): Promise<string> {
    const folder = resolveUploadFolder(requested, isAdmin);
    if (!file) throw new AppError(400, 'IMAGE_INVALID', 'Chưa chọn ảnh để tải lên');
    const key = `images/${folder}/${randomUUID()}.webp`;
    await this.storage.put(key, await this.converter.toCleanWebp(file), 'image/webp');
    return key;
  }
}
