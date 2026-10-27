import { normalizeTitle, parseMinutes, stripHtml } from './text';

describe('normalizeTitle', () => {
  it('lowercases, drops accents/punctuation, maps & to and', () => {
    expect(normalizeTitle("I'm Sorry, I Love You!")).toBe('i m sorry i love you');
    expect(normalizeTitle('Tom & Jerry')).toBe('tom and jerry');
    expect(normalizeTitle('Đại Chiến')).toBe('dai chien');
    expect(normalizeTitle(null)).toBe('');
  });
});

describe('parseMinutes', () => {
  it('parses common KKPhim formats', () => {
    expect(parseMinutes('100 phút')).toBe(100);
    expect(parseMinutes('45 phút/tập')).toBe(45);
    expect(parseMinutes('1 giờ 30 phút')).toBe(90);
    expect(parseMinutes('2 giờ')).toBe(120);
    expect(parseMinutes('90')).toBe(90);
  });
  it('returns null for junk and never 0', () => {
    for (const j of ['Đang cập nhật', '?', '', null, undefined, '0 phút', 'N/A']) expect(parseMinutes(j as any)).toBeNull();
  });
});

describe('stripHtml', () => {
  it('removes tags and entities and trims', () => {
    expect(stripHtml('<p>Hello&nbsp;<b>world</b></p> ')).toBe('Hello world');
    expect(stripHtml('  ')).toBe('');
    expect(stripHtml(undefined)).toBe('');
  });
});
