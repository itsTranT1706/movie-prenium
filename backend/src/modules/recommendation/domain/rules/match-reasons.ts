import type { LikedMovie, MatchSubject } from '../entities/match.entity';

const MAX_REASONS = 3;
const MIN_MOVIES_OF_GENRE = 3;
/** Someone who saw a hundred movies saw three of every genre. */
const MIN_SHARE_OF_GENRE = 0.2;
const MIN_MOVIES_WITH_ACTOR = 2;

const key = (name: string) => name.normalize('NFC').trim().toLowerCase();

/** The names of [names] by the number of [lists] they are in, the most frequent first. */
function countIn(names: string[], lists: string[][]): { name: string; count: number }[] {
  const known = lists.map((list) => new Set(list.map(key)));
  return names
    .map((name) => ({ name: name.trim(), count: known.filter((list) => list.has(key(name))).length }))
    .sort((a, b) => b.count - a.count);
}

const relation = (movie: LikedMovie) => (movie.isLoved ? 'bạn yêu thích' : 'bạn đã xem');

/** Why a movie fits somebody, each with a fact from their own history. [similar] is the liked movie closest to it. */
export function matchReasons(movie: MatchSubject, liked: LikedMovie[], similar: LikedMovie | null): string[] {
  const reasons: string[] = [];

  const enough = Math.max(MIN_MOVIES_OF_GENRE, liked.length * MIN_SHARE_OF_GENRE);
  const genres = countIn(
    movie.genres,
    liked.map((m) => m.genres),
  ).filter(({ count }) => count >= enough);
  if (genres.length) {
    const names = genres.slice(0, 2).map(({ name }) => name);
    reasons.push(`Bạn thường xem phim ${names.join(', ')}`);
  }

  const [actor] = countIn(
    movie.castNames,
    liked.map((m) => m.castNames),
  );
  if (actor?.count >= MIN_MOVIES_WITH_ACTOR) {
    reasons.push(`Có ${actor.name}, diễn viên trong ${actor.count} phim bạn đã xem hoặc yêu thích`);
  }

  if (similar) reasons.push(`Tương đồng với ${similar.title} ${relation(similar)}`);

  const directors = new Set(movie.directors.map(key));
  const sameDirector = liked.find((m) => m !== similar && m.directors.some((name) => directors.has(key(name))));
  if (sameDirector) reasons.push(`Cùng đạo diễn với ${sameDirector.title} ${relation(sameDirector)}`);

  return reasons.slice(0, MAX_REASONS);
}
