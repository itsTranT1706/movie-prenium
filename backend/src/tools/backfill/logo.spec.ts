import { pickBestLogo } from './logo';
const l = (p: string, lang: string | null, va = 0, vc = 0) => ({
  file_path: p,
  iso_639_1: lang,
  vote_average: va,
  vote_count: vc,
});

describe('pickBestLogo', () => {
  it('prefers vi over en over no-language', () => {
    expect(pickBestLogo([l('/n.png', null, 9), l('/e.png', 'en', 5), l('/v.png', 'vi', 1)])?.file_path).toBe('/v.png');
    expect(pickBestLogo([l('/n.png', null, 9), l('/e.png', 'en', 1)])?.file_path).toBe('/e.png');
    expect(pickBestLogo([l('/n.png', null, 1)])?.file_path).toBe('/n.png');
  });
  it('ranks within a language by vote_average then vote_count', () => {
    expect(pickBestLogo([l('/a.png', 'en', 5, 1), l('/b.png', 'en', 5, 9), l('/c.png', 'en', 4, 99)])?.file_path).toBe(
      '/b.png',
    );
  });
  it('ignores other languages, svg files and empty input', () => {
    expect(pickBestLogo([l('/f.png', 'fr', 9)])).toBeNull();
    expect(pickBestLogo([l('/s.svg', 'en', 9)])).toBeNull();
    expect(pickBestLogo(undefined)).toBeNull();
    expect(pickBestLogo([])).toBeNull();
  });
});
