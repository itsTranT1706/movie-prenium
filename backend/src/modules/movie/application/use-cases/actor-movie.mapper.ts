import { IActorRepository, Movie } from '../../domain';

type ActorWithMovies = NonNullable<
  Awaited<ReturnType<IActorRepository['findByExternalIdWithMovies']>>
>;

/** Maps a stored movie linked to an actor back to the domain Movie. */
export function actorMovieToDomain(m: ActorWithMovies['movies'][number]): Movie {
  return Movie.create(m.id, {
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
  });
}
