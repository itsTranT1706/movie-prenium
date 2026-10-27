import { B2Service } from './b2.service';

describe('B2Service.extractKeyFromUrl', () => {
  const service = new B2Service({} as any);

  it('decodes percent-encoded paths so keys with spaces match the stored object', () => {
    expect(
      service.extractKeyFromUrl('https://img.example.com/subtitles/m1/123-Colony%202026%20H%20265.vi.srt'),
    ).toBe('subtitles/m1/123-Colony 2026 H 265.vi.srt');
  });

  it('keeps plain keys unchanged', () => {
    expect(service.extractKeyFromUrl('https://img.example.com/posters/a.webp')).toBe('posters/a.webp');
  });

  it('falls back to the raw path when the encoding is malformed', () => {
    expect(service.extractKeyFromUrl('https://img.example.com/a%E0%A4%A.srt')).toBe('a%E0%A4%A.srt');
  });
});
