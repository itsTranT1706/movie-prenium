import { readSubtitle } from './subtitle-text';

const SRT = '1\r\n00:00:01,000 --> 00:00:02,500\r\nXin chào\r\n';

describe('readSubtitle', () => {
  it('knows the format by the content', () => {
    expect(readSubtitle(Buffer.from(SRT))).toEqual({ type: 'srt', text: SRT.replace(/\r\n/g, '\n') });
    expect(readSubtitle(Buffer.from('WEBVTT\n\n00:01.000 --> 00:02.000\nHi')).type).toBe('vtt');
  });

  it('reads the encodings of Windows editors', () => {
    expect(readSubtitle(Buffer.from(`\uFEFF${SRT}`)).text).toMatch(/^1\n/);
    expect(readSubtitle(Buffer.from(`\uFEFF${SRT}`, 'utf16le')).text).toContain('Xin chào');
  });

  it.each([
    ['a web page', Buffer.from('<script>alert(1)</script>')],
    ['a picture', Buffer.from([0x89, 0x50, 0x4e, 0x47, 0, 0, 0])],
    ['text in an old encoding', Buffer.concat([Buffer.from(SRT), Buffer.from([0xe0, 0x20])])],
    ['binary data behind a cue', Buffer.from(`${SRT}\0\0`)],
    ['nothing', Buffer.alloc(0)],
  ])('refuses %s', (_name, data) => {
    expect(() => readSubtitle(data)).toThrow(expect.objectContaining({ code: 'SUBTITLE_INVALID' }));
  });
});
