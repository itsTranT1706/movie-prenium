export type ClientPlatform = 'app' | 'web_mobile' | 'web_desktop' | 'tv' | 'unknown';

/** Best guess from the User-Agent. The Flutter app sends Dart's default one ("Dart/3.x (dart:io)"). */
export function detectPlatform(userAgent?: string | string[]): ClientPlatform {
  const ua = Array.isArray(userAgent) ? userAgent[0] : userAgent;
  if (!ua) return 'unknown';
  if (/^Dart\//i.test(ua)) return 'app';
  if (/smart-?tv|tizen|web0s|webos|googletv|android tv|\bAFT\w+|bravia|hbbtv/i.test(ua)) return 'tv';
  if (/mobi|android|iphone|ipad|ipod/i.test(ua)) return 'web_mobile';
  if (/mozilla/i.test(ua)) return 'web_desktop';
  return 'unknown';
}
