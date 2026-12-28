import { commentImage } from './comment-image';

describe('commentImage', () => {
  const cdn = process.env.B2_PUBLIC_URL;
  beforeAll(() => (process.env.B2_PUBLIC_URL = 'https://img.test'));
  afterAll(() => (process.env.B2_PUBLIC_URL = cdn));

  it.each([
    ['https://img.test/images/general/a.webp', 'images/general/a.webp'],
    ['images/general/a.webp', 'images/general/a.webp'],
    ['https://media.tenor.com/x.gif', 'https://media.tenor.com/x.gif'],
    ['https://media1.giphy.com/media/x/giphy.gif', 'https://media1.giphy.com/media/x/giphy.gif'],
  ])('keeps %s', (url, stored) => expect(commentImage(url)).toBe(stored));

  it.each([
    'https://tracker.example/pixel.gif',
    'http://media.tenor.com/x.gif',
    'https://giphy.com.evil.example/x.gif',
    'https://eviltenor.com/x.gif',
    '//tracker.example/x.gif',
    'javascript:alert(1)',
    'images/../../secret',
  ])('refuses %s', (url) => expect(commentImage(url)).toBeNull());
});
