import { Injectable } from '@nestjs/common';
import { Result } from '@/shared/domain';
import { TMDBMovieProvider } from '../../infrastructure/adapters';
import { ActorProfileDTO } from '../dtos/actor-profile.dto';
import { PrismaService } from '@/shared/infrastructure/prisma';
import { Movie } from '../../domain';
import { ImageService } from '@/modules/image/image.service';

@Injectable()
export class GetActorProfileUseCase {
  constructor(
    private readonly tmdbProvider: TMDBMovieProvider,
    private readonly prisma: PrismaService,
    private readonly imageService: ImageService,
  ) {}

  async execute(actorId: string): Promise<Result<ActorProfileDTO>> {
    try {
      if (!this.tmdbProvider.getActorProfile) {
        return Result.fail(
          new Error('Provider does not support fetching actor profile'),
        );
      }

      // 1. Run TMDB + DB queries in parallel so DB is never blocked by TMDB slowness.
      //    TMDB already has a 5-second AbortController timeout inside TMDBApiClient.get()
      const [tmdbResult, actor] = await Promise.all([
        this.tmdbProvider.getActorProfile(actorId, 'vi-VN').catch(() => null),
        this.prisma.actor.findUnique({
          where: { externalId: actorId },
          include: {
            movies: {
              where: { provider: 'kkphim' },
              orderBy: { releaseDate: 'desc' },
            },
          },
        }),
      ]);

      let profile: ActorProfileDTO | null = null;
      if (tmdbResult) {
        tmdbResult.profileUrl =
          (await this.imageService.processExternalImageUrl(tmdbResult.profileUrl)) ??
          null;
        profile = tmdbResult;
      }

      // 2. If TMDB failed or timed out, build a fallback profile from local DB
      if (!profile) {
        if (!actor) {
          return Result.fail(new Error('Actor not found'));
        }
        profile = new ActorProfileDTO({
          id: Number(actor.externalId) || 0,
          name: actor.name,
          biography: '',
          birthday: null,
          deathday: null,
          placeOfBirth: null,
          profileUrl:
            (await this.imageService.processExternalImageUrl(actor.profileUrl)) ?? null,
          knownForDepartment: actor.knownForDepartment || 'Acting',
          movies: [],
        });
      }

      // 3. Always set movies list to local DB data (source of truth for playable links) and use local name
      if (actor) {
        profile.name = actor.name;
        profile.movies = actor.movies.map((m) =>
          Movie.create(m.id, {
            externalId: m.externalId || undefined,
            slug: m.slug || undefined,
            title: m.title,
            originalTitle: m.originalTitle || undefined,
            mediaType: m.mediaType as any,
            description: m.description || undefined,
            posterUrl: m.posterUrl || undefined,
            backdropUrl: m.backdropUrl || undefined,
            logoUrl: m.logoUrl || undefined,
            backdrops: m.backdrops,
            posters: m.posters,
            trailerUrl: m.trailerUrl || undefined,
            releaseDate: m.releaseDate || undefined,
            duration: m.duration || undefined,
            rating: m.rating || undefined,
            genres: m.genres,
            quality: m.quality || undefined,
            lang: m.lang || undefined,
            episodeCurrent: m.episodeCurrent || undefined,
            provider: m.provider,
            streamUrl: m.streamUrl || undefined,
            createdAt: m.createdAt,
            updatedAt: m.updatedAt,
          }),
        );
      } else {
        profile.movies = [];
      }

      return Result.ok(profile);
    } catch (error) {
      return Result.fail(error as Error);
    }
  }
}
