import { registerAs } from '@nestjs/config';

/** Websites allowed to call the API from a browser. Also read when the WebSocket gateway is defined, before any config. */
export function corsOrigins(): string[] {
  const list = process.env.CORS_ORIGINS || process.env.FRONTEND_URL || '';
  return list
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
}

export default registerAs('app', () => ({
  port: parseInt(process.env.PORT || '3001', 10),
  corsOrigins: corsOrigins(),
  avatarFallbackUrl: 'https://i.pravatar.cc/150',
}));
