import type { Subtitle } from '../entities/subtitle.entity';
import { onePerLanguage } from './one-per-language';

const subtitle = (id: string, language: string, more: Partial<Subtitle> = {}): Subtitle => ({
  id,
  movieId: 'm',
  episodeNumber: 2,
  language,
  label: `file ${id}`,
  url: '',
  isDefault: false,
  createdAt: new Date(2026, 0, Number(id)),
  updatedAt: new Date(),
  ...more,
});
const shown = (rows: Subtitle[]) => onePerLanguage(rows).map((s) => [s.id, s.language, s.label]);

describe('onePerLanguage', () => {
  it('lists each language once, by its name, Vietnamese first', () => {
    expect(shown([subtitle('1', 'en'), subtitle('2', 'ko'), subtitle('3', 'vi')])).toEqual([
      ['3', 'vi', 'Tiếng Việt'],
      ['1', 'en', 'Tiếng Anh'],
      ['2', 'ko', 'Tiếng Hàn'],
    ]);
  });

  it('takes the newest file of a language, unless an older one is the default', () => {
    expect(shown([subtitle('1', 'vi'), subtitle('2', 'vi')])[0][0]).toBe('2');
    expect(shown([subtitle('1', 'vi', { isDefault: true }), subtitle('2', 'vi')])[0][0]).toBe('1');
  });

  it('treats other spellings of a code as the same language', () => {
    expect(shown([subtitle('1', 'VI'), subtitle('2', 'vie'), subtitle('3', 'vi')])).toHaveLength(1);
  });

  it('keeps the label of a code it does not know', () => {
    expect(shown([subtitle('1', 'xx')])).toEqual([['1', 'xx', 'file 1']]);
  });
});
