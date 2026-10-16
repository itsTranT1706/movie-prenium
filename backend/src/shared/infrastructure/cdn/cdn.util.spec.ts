import {
  imageForStorage,
  isImageOfKind,
  isLogoPath,
  managedKindOf,
  resolveImageFieldsInTree,
  sanitizeLogoPath,
} from './cdn.util';

describe('managedKindOf', () => {
  it('reads the owner kind from a stored path or a CDN URL', () => {
    expect(managedKindOf('movies/poster/a.webp')).toBe('poster');
    expect(managedKindOf('/movies/backdrop/a.webp')).toBe('backdrop');
    expect(managedKindOf('https://img.phephimblog.buzz/movies/logo/a.webp')).toBe('logo');
    expect(managedKindOf('https://phimimg.com/uploads/a.webp')).toBeNull();
  });
});

describe('isImageOfKind (whitelist)', () => {
  it('a managed file is valid only for its own kind', () => {
    expect(isImageOfKind('logo', 'movies/logo/a.webp')).toBe(true);
    expect(isImageOfKind('logo', 'movies/poster/a.webp')).toBe(false);
    expect(isImageOfKind('logo', 'https://img.x/movies/backdrop/a.webp')).toBe(false);
    expect(isImageOfKind('poster', 'movies/logo/a.webp')).toBe(false);
    expect(isImageOfKind('backdrop', 'movies/poster/a.webp')).toBe(false);
    expect(isImageOfKind('poster', 'movies/poster/a.webp')).toBe(true);
  });

  it('a logo outside our folder must come from TMDB; any other source is rejected', () => {
    expect(isLogoPath('https://image.tmdb.org/t/p/original/abc.png')).toBe(true);
    for (const bad of [
      'https://phimimg.com/uploads/thumb/a.webp',
      'https://example.com/logo.png',
      'posters/a.webp',
      'images/general/uuid.webp',
      'http://image.tmdb.org/t/p/original/abc.png',
      '',
      '   ',
    ]) {
      expect(isLogoPath(bad)).toBe(false);
    }
  });

  it('external posters/backdrops are accepted', () => {
    expect(isImageOfKind('poster', 'https://phimimg.com/uploads/a-poster.webp')).toBe(true);
  });
});

describe('sanitizeLogoPath', () => {
  it('keeps valid logos and drops everything else', () => {
    expect(sanitizeLogoPath('movies/logo/a.webp')).toBe('movies/logo/a.webp');
    expect(sanitizeLogoPath('https://image.tmdb.org/t/p/w500/abc.png')).toBe('https://image.tmdb.org/t/p/w500/abc.png');
    expect(sanitizeLogoPath('movies/poster/a.webp')).toBeUndefined();
    expect(sanitizeLogoPath(null)).toBeUndefined();
    expect(sanitizeLogoPath(undefined)).toBeUndefined();
  });
});

describe('imageForStorage', () => {
  it('leaves the column untouched (undefined) for a missing or invalid value, never another image', () => {
    expect(imageForStorage('logo', undefined)).toBeUndefined();
    expect(imageForStorage('logo', 'movies/poster/a.webp')).toBeUndefined();
    expect(imageForStorage('logo', 'https://example.com/x.png')).toBeUndefined();
    expect(imageForStorage('poster', 'movies/logo/a.webp')).toBeUndefined();
  });

  it('clears only on an explicit null or empty string', () => {
    expect(imageForStorage('logo', null)).toBeNull();
    expect(imageForStorage('logo', '')).toBeNull();
  });

  it('rejects a logo identical to the item poster/backdrop', () => {
    const logo = 'https://image.tmdb.org/t/p/original/abc.png';
    expect(imageForStorage('logo', logo, { posterUrl: logo })).toBeUndefined();
    expect(imageForStorage('logo', logo, { backdropUrl: logo })).toBeUndefined();
  });

  it('stores a valid value as a stored path', () => {
    expect(imageForStorage('logo', 'movies/logo/a.webp', { posterUrl: 'movies/poster/a.webp' })).toBe('movies/logo/a.webp');
    expect(imageForStorage('poster', 'https://phimimg.com/p.webp')).toBe('https://phimimg.com/p.webp');
  });
});

describe('resolveImageFieldsInTree logo guard', () => {
  it('nulls an invalid logoUrl anywhere in the response and resolves a valid one', () => {
    const tree = {
      data: [
        { title: 'poster-as-logo', logoUrl: 'movies/poster/a.webp' },
        { title: 'abs-poster', logoUrl: 'https://img.x/movies/poster/a.webp' },
        { title: 'unknown-host', logoUrl: 'https://example.com/a.png' },
        { title: 'tmdb', logoUrl: 'https://image.tmdb.org/t/p/original/abc.png' },
      ],
    };
    resolveImageFieldsInTree(tree);
    expect(tree.data.map((d) => d.logoUrl)).toEqual([
      null,
      null,
      null,
      'https://image.tmdb.org/t/p/original/abc.png',
    ]);
  });
});
