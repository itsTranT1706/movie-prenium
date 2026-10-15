import { sanitizeLogoPath } from './cdn.util';

describe('sanitizeLogoPath', () => {
  it('drops a logo that points at the poster folder (leftover of the poster-as-logo bug)', () => {
    expect(sanitizeLogoPath('movies/poster/some-movie.webp')).toBeUndefined();
    expect(sanitizeLogoPath('/movies/poster/some-movie.webp')).toBeUndefined();
  });

  it('keeps real logos', () => {
    expect(sanitizeLogoPath('movies/logo/some-movie.webp')).toBe('movies/logo/some-movie.webp');
    expect(sanitizeLogoPath('https://image.tmdb.org/t/p/w500/abc.png')).toBe('https://image.tmdb.org/t/p/w500/abc.png');
  });

  it('returns undefined for empty values', () => {
    expect(sanitizeLogoPath(null)).toBeUndefined();
    expect(sanitizeLogoPath(undefined)).toBeUndefined();
    expect(sanitizeLogoPath('')).toBeUndefined();
  });
});
