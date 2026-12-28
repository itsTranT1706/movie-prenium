import { isAbsoluteUrl, toStoredImagePath } from '@/shared/utils/image-path';

const GIF_HOSTS = /(^|\.)(giphy\.com|tenor\.com)$/;

/**
 * The picture of a comment as it is stored; null when it may not be used. Everyone who reads the comment loads it, so an
 * address of any other server would hand that server the visitors of the page.
 */
export function commentImage(url: string): string | null {
  const stored = toStoredImagePath(url.trim());
  if (!isAbsoluteUrl(stored)) return /^images\/[\w-]+\/[\w.-]+$/.test(stored) ? stored : null;
  if (!URL.canParse(stored)) return null;
  const { protocol, hostname } = new URL(stored);
  return protocol === 'https:' && GIF_HOSTS.test(hostname) ? stored : null;
}
