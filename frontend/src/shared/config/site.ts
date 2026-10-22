/** Public web origin used in share links and Open Graph tags. Override per environment with NEXT_PUBLIC_SITE_URL. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://phephimblog.buzz').replace(/\/+$/, '');
