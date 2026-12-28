/** Which movies we hold subtitles in two languages for. */
export interface BilingualMoviesPort {
  isBilingual(slug: string): boolean;
  addSlug(slug: string): void;
  removeSlug(slug: string): void;
}

export const BILINGUAL_MOVIES = Symbol('BILINGUAL_MOVIES');
