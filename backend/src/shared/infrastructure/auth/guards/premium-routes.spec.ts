jest.mock('uuid', () => ({ v4: () => 'test-id' }));

import { GUARDS_METADATA } from '@nestjs/common/constants';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';
import { TierGuard } from './tier.guard';
import { MovieController } from '@/modules/movie/infrastructure/controllers/movie.controller';
import { CollectionController } from '@/modules/collection/infrastructure/controllers/collection.controller';
import { CuratedListController } from '@/modules/curated-list/infrastructure/controllers/curated-list.controller';
import { CuratedMovieController } from '@/modules/curated-movie/infrastructure/controllers/curated-movie.controller';
import { TopBannerController } from '@/modules/top-banner/infrastructure/controllers/top-banner.controller';
import { SkipIntroController } from '@/modules/skip-intro/infrastructure/controllers/skip-intro.controller';
import { RecommendationController } from '@/modules/recommendation/infrastructure/controllers/recommendation.controller';
import { StreamingController } from '@/modules/streaming/infrastructure/controllers/streaming.controller';
import { WatchTogetherController } from '@/modules/watch-together/infrastructure/controllers/watch-together.controller';
import { CommentController } from '@/modules/comment/infrastructure/controllers/comment.controller';
import { MovieReactionController } from '@/modules/movie/infrastructure/controllers/movie-reaction.controller';
import { ExclusiveController } from '@/modules/exclusive/exclusive.controller';

type Handler = (...args: unknown[]) => unknown;

/** Methods Nest routes (those carrying `path` metadata), so helpers on the class are not checked. */
function routeHandlers(controller: { prototype: object }): [string, Handler][] {
  return Object.getOwnPropertyNames(controller.prototype)
    .filter((name) => name !== 'constructor')
    .map((name) => [name, (controller.prototype as Record<string, Handler>)[name]] as [string, Handler])
    .filter(([, fn]) => typeof fn === 'function' && Reflect.hasMetadata('path', fn));
}

const guardsOf = (target: object): unknown[] => Reflect.getMetadata(GUARDS_METADATA, target) ?? [];
const isPublic = (target: object): boolean => Reflect.getMetadata(IS_PUBLIC_KEY, target) === true;

/**
 * The web decoy page is only a UI: what keeps the catalog away from anyone who is not PRO/ADMIN is the backend.
 * Every route of these controllers must be authenticated and tier-checked, never left @Public.
 */
describe('premium catalog routes are enforced by the backend', () => {
  const controllers = [
    MovieController,
    CollectionController,
    CuratedListController,
    CuratedMovieController,
    TopBannerController,
    SkipIntroController,
    RecommendationController,
    StreamingController,
    WatchTogetherController,
    CommentController,
    MovieReactionController,
    ExclusiveController,
  ];

  describe.each(controllers.map((c) => [c.name, c] as const))('%s', (_name, controller) => {
    it('is not @Public at class level', () => {
      expect(isPublic(controller)).toBe(false);
    });

    it.each(routeHandlers(controller))('%s is not @Public', (_method, handler) => {
      expect(isPublic(handler)).toBe(false);
    });

    it.each(routeHandlers(controller))('%s is protected by TierGuard or an ADMIN role', (_method, handler) => {
      const tierChecked = guardsOf(controller).includes(TierGuard) || guardsOf(handler).includes(TierGuard);
      const adminOnly = Reflect.getMetadata('roles', handler) !== undefined || Reflect.getMetadata('roles', controller) !== undefined;
      expect(tierChecked || adminOnly).toBe(true);
    });
  });
});
