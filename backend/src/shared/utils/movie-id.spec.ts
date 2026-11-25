import { isMovieSlug, isUuid } from './movie-id';

describe('movie-id', () => {
  it('detects UUIDs case-insensitively', () => {
    expect(isUuid('3f2b8c1e-1a2b-4c3d-8e9f-0a1b2c3d4e5f')).toBe(true);
    expect(isUuid('3F2B8C1E-1A2B-4C3D-8E9F-0A1B2C3D4E5F')).toBe(true);
    expect(isUuid('12345')).toBe(false);
    expect(isUuid('the-batman')).toBe(false);
  });

  it('treats only non-UUID, non-numeric ids as slugs', () => {
    expect(isMovieSlug('the-batman')).toBe(true);
    expect(isMovieSlug('12345')).toBe(false);
    expect(isMovieSlug('3f2b8c1e-1a2b-4c3d-8e9f-0a1b2c3d4e5f')).toBe(false);
  });
});
