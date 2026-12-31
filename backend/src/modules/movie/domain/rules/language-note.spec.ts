import { languageNote } from './language-note';

describe('languageNote', () => {
  it.each([
    [['Tiếng Việt (Thuyết minh)', 'Tiếng Anh'], ['en', 'vi'], 'Vietsub + Thuyết Minh'],
    [['Tiếng Việt (Lồng tiếng)', 'Tiếng Việt (Thuyết minh)'], ['VIE'], 'Vietsub + Lồng Tiếng + Thuyết Minh'],
    [['Tiếng Việt (Thuyết minh)'.normalize('NFD')], [], 'Thuyết Minh'],
    [['Tiếng Anh'], ['vi-VN'], 'Vietsub'],
    [['Tiếng Việt', 'Tiếng Anh'], ['en', 'vix'], null],
    [[], [], null],
  ])('%j with subtitles %j is %j', (audio, subtitles, expected) => {
    expect(languageNote(audio, subtitles)).toBe(expected);
  });
});
