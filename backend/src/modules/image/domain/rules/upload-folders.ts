import { AppError } from '@/shared/domain';

/** Every folder a client may upload into, and who may. A new purpose is added here, never taken from a request. */
export const UPLOAD_FOLDERS = {
  general: 'USER',
  avatars: 'USER',
  comments: 'USER',
  chat: 'USER',
  backdrops: 'USER',
  banners: 'ADMIN',
  collections: 'ADMIN',
  notifications: 'ADMIN',
  reviews: 'ADMIN',
} as const satisfies Record<string, 'USER' | 'ADMIN'>;

export type UploadFolder = keyof typeof UPLOAD_FOLDERS;

export function resolveUploadFolder(requested: unknown, isAdmin: boolean): UploadFolder {
  const name = requested ?? 'general';
  // hasOwn: "constructor" and friends exist on every object.
  if (typeof name !== 'string' || !Object.hasOwn(UPLOAD_FOLDERS, name)) {
    throw new AppError(400, 'UPLOAD_FOLDER_INVALID', 'Thư mục tải lên không hợp lệ');
  }
  const folder = name as UploadFolder;
  if (UPLOAD_FOLDERS[folder] === 'ADMIN' && !isAdmin) {
    throw new AppError(403, 'UPLOAD_FOLDER_FORBIDDEN', 'Bạn không có quyền tải ảnh vào thư mục này');
  }
  return folder;
}
