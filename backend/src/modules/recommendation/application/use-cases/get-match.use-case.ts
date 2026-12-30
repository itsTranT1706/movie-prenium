import { Inject, Injectable, Logger } from '@nestjs/common';
import { MOVIE_VECTORS, MovieVectorsPort } from '@/modules/movie/domain';
import {
  LikedMovie,
  MATCH_REPOSITORY,
  matchReasons,
  MatchRepositoryPort,
  matchScore,
  MIN_SAMPLE,
  MovieMatch,
  rankIn,
  similarity,
  TASTE_REPOSITORY,
  TasteRepositoryPort,
} from '../../domain';

const MIN_LIKED = 5;
const MAX_LIKED = 200;
const SAMPLE_SIZE = 400;
const SAMPLE_LIFETIME_MS = 86_400_000;
/** A liked movie is worth naming when it is closer to this one than nearly all of the catalog. */
const SIMILAR_RANK = 0.95;

/** How well a movie fits what a user watched and liked, and why. */
@Injectable()
export class GetMatchUseCase {
  private readonly logger = new Logger(GetMatchUseCase.name);
  private sample: { vectors: Float32Array[]; until: number } | null = null;

  constructor(
    @Inject(MATCH_REPOSITORY) private readonly matches: MatchRepositoryPort,
    @Inject(TASTE_REPOSITORY) private readonly tastes: TasteRepositoryPort,
    @Inject(MOVIE_VECTORS) private readonly vectors: MovieVectorsPort,
  ) {}

  /** Null when too little is known, when the movie does not fit, or when no reason can be given. Clients show nothing. */
  async execute(userId: string, reference: string): Promise<MovieMatch | null> {
    try {
      return await this.match(userId, reference);
    } catch (error) {
      this.logger.error(`No match for ${userId}`, (error as Error).stack);
      return null;
    }
  }

  private async match(userId: string, reference: string): Promise<MovieMatch | null> {
    const [movie, everythingLiked, taste] = await Promise.all([
      this.matches.findMovie(reference),
      this.matches.findLiked(userId, MAX_LIKED),
      this.tastes.findTaste(userId),
    ]);
    // Having liked this very movie says nothing about how well it fits.
    const liked = everythingLiked.filter(({ id }) => id !== movie?.id);
    if (!movie || !taste || liked.length < MIN_LIKED) return null;

    const [vectors, sample] = await Promise.all([
      this.matches.findVectors([movie.id, ...liked.map(({ id }) => id)]),
      this.catalogSample(),
    ]);
    // Movies of our own CMS have theirs in the vector store only.
    const vector = vectors.get(movie.id) ?? (await this.vectors.getVector(movie.id));
    const score = vector && matchScore(vector, taste, sample);
    if (!score) return null;

    const reasons = matchReasons(movie, liked, mostSimilar(vector, liked, vectors, sample));
    return reasons.length ? { score, reasons } : null;
  }

  /** The same for everybody, so that a score does not change from one visit to the next. */
  private async catalogSample(): Promise<Float32Array[]> {
    if (!this.sample || this.sample.until < Date.now()) {
      const vectors = (await this.matches.sampleVectors(SAMPLE_SIZE)).map((vector) => Float32Array.from(vector));
      // Too small a sample is not kept: the catalog may be filling up.
      if (vectors.length < MIN_SAMPLE) return vectors;
      this.sample = { vectors, until: Date.now() + SAMPLE_LIFETIME_MS };
    }
    return this.sample.vectors;
  }
}

function mostSimilar(
  movie: number[],
  liked: LikedMovie[],
  vectors: Map<string, number[]>,
  sample: Float32Array[],
): LikedMovie | null {
  const [closest] = liked
    .flatMap((other) => {
      const vector = vectors.get(other.id);
      return vector ? [{ other, value: similarity(movie, vector) }] : [];
    })
    .sort((a, b) => b.value - a.value);
  return closest && rankIn(sample, movie, closest.value) >= SIMILAR_RANK ? closest.other : null;
}
