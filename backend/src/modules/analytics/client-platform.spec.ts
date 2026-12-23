import { detectPlatform } from './client-platform';

describe('detectPlatform', () => {
  it.each([
    ['Dart/3.5 (dart:io)', 'app'],
    ['Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/130 Mobile Safari/537.36', 'web_mobile'],
    ['Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)', 'web_mobile'],
    ['Mozilla/5.0 (SMART-TV; Linux; Tizen 7.0) AppleWebKit/537.36', 'tv'],
    ['Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/130 Safari/537.36', 'web_desktop'],
    ['curl/8.0', 'unknown'],
    [undefined, 'unknown'],
  ])('%s', (ua, expected) => expect(detectPlatform(ua)).toBe(expected));
});
