import type { ImageService } from '@/modules/image/application';
import { mapWithConcurrency } from '@/shared/utils/map-with-concurrency';
import type { CastMember } from '../../domain';

/** Max concurrent actor photo re-hosts. */
const PHOTO_CONCURRENCY = 4;

/** The cast with its photos on our storage. A photo that cannot be copied is left out: a TMDB link is never stored. */
export function rehostCastPhotos(images: ImageService, cast: CastMember[]): Promise<CastMember[]> {
  return mapWithConcurrency(cast, PHOTO_CONCURRENCY, async (member) => {
    const photo = await images.rehostActorPhoto(member.id, member.profileUrl).catch(() => null);
    return { ...member, profileUrl: typeof photo === 'string' && !photo.includes('tmdb.org') ? photo : null };
  });
}
