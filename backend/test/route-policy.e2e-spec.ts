import { GUARDS_METADATA, METHOD_METADATA, PATH_METADATA } from '@nestjs/common/constants';
import { RequestMethod } from '@nestjs/common';
import { DiscoveryModule, DiscoveryService, MetadataScanner } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import { AppModule } from '@/app.module';
import { IS_PUBLIC_KEY } from '@/shared/infrastructure/auth/decorators/public.decorator';
import { TierGuard } from '@/shared/infrastructure/auth/guards';

type Policy = 'public' | 'account' | 'premium' | 'admin';

/**
 * Who may call each route. Everything not named here must be for PRO or for admins, so a new route that someone forgets
 * to protect fails this test instead of going live.
 */
const PUBLIC = [
  'POST auth/register',
  'POST auth/login',
  'POST auth/refresh',
  'GET auth/session',
  // The magazine part of the website.
  'GET reviews/:slug',
  'GET reviews/categories',
  'GET reviews/category/:slug',
  'GET reviews/category/:slug/sections',
  'GET reviews/sections/:id',
  // The browser's <track> element sends no token.
  'GET subtitles/:movieId',
  'GET subtitles/proxy/:id',
];
/** Prefixes of a person's own things, open to FREE accounts as well. */
const ACCOUNT =
  /^\w+ (auth\/(me|logout)|users\/|favorites|watchlists|watch-history|search-history|sync|images\/upload|reports$|user-events)/;

describe('every route of the API', () => {
  let routes: { route: string; policy: Policy }[];

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule, DiscoveryModule] }).compile();
    const scanner = moduleRef.get(MetadataScanner);
    routes = moduleRef
      .get(DiscoveryService)
      .getControllers()
      .flatMap(({ metatype }) => {
        if (!metatype) return [];
        const prototype = metatype.prototype as Record<string, object>;
        const read = <T>(key: string, name: string) =>
          [prototype[name], metatype].map((target) => Reflect.getMetadata(key, target) as T | undefined);
        return scanner.getAllMethodNames(prototype).flatMap((name) => {
          const path = Reflect.getMetadata(PATH_METADATA, prototype[name]) as string | undefined;
          if (path === undefined) return [];
          const method = RequestMethod[Reflect.getMetadata(METHOD_METADATA, prototype[name]) as number];
          const base = Reflect.getMetadata(PATH_METADATA, metatype) as string;
          const policy: Policy = read<boolean>(IS_PUBLIC_KEY, name).some(Boolean)
            ? 'public'
            : read<string[]>('roles', name).some((roles) => roles?.includes('ADMIN'))
              ? 'admin'
              : read<unknown[]>(GUARDS_METADATA, name).some((guards) => guards?.includes(TierGuard))
                ? 'premium'
                : 'account';
          return [
            {
              route: `${method} ${[base, path]
                .map((p) => p.replace(/^\/|\/$/g, ''))
                .filter(Boolean)
                .join('/')}`,
              policy,
            },
          ];
        });
      });
  });

  const withPolicy = (policy: Policy) => routes.filter((r) => r.policy === policy).map((r) => r.route);

  it('was found', () => {
    expect(routes.length).toBeGreaterThan(100);
    expect(withPolicy('admin').length).toBeGreaterThan(30);
  });

  it('is open to strangers only where listed', () => {
    expect(withPolicy('public').sort()).toEqual([...PUBLIC].sort());
  });

  it('is open to FREE accounts only for their own things', () => {
    expect(withPolicy('account').filter((route) => !ACCOUNT.test(route))).toEqual([]);
  });

  it('needs an admin wherever the path says so', () => {
    expect(routes.filter((r) => /\badmin\b/.test(r.route) && r.policy !== 'admin')).toEqual([]);
  });
});
