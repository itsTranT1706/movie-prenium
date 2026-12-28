import { B2Service } from './b2.service';

describe('B2Service.keyOf', () => {
  const service = new B2Service({ get: () => undefined } as any);

  it('decodes percent-encoded paths so keys with spaces match the stored object', () => {
    expect(service.keyOf('https://img.example.com/subtitles/m1/123-Colony%202026%20H%20265.vi.srt')).toBe(
      'subtitles/m1/123-Colony 2026 H 265.vi.srt',
    );
  });

  it('keeps plain keys unchanged', () => {
    expect(service.keyOf('https://img.example.com/posters/a.webp')).toBe('posters/a.webp');
  });

  it('falls back to the raw path when the encoding is malformed', () => {
    expect(service.keyOf('https://img.example.com/a%E0%A4%A.srt')).toBe('a%E0%A4%A.srt');
  });

  it('leaves out the path of our public address', () => {
    const config = { get: (key: string) => (key === 'B2_PUBLIC_URL' ? 'https://s3.test/bucket/' : undefined) };
    expect(new B2Service(config as any).keyOf('https://s3.test/bucket/subtitles/m1/a.srt')).toBe('subtitles/m1/a.srt');
  });
});
