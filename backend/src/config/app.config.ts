import { registerAs } from '@nestjs/config';

export default registerAs('app', () => ({
  port: parseInt(process.env.PORT || '3001', 10),
  frontendUrl: process.env.FRONTEND_URL,
  corsOrigins: process.env.CORS_ORIGINS 
    ? process.env.CORS_ORIGINS.split(',').map(origin => origin.trim()) 
    : [process.env.FRONTEND_URL].filter(Boolean),
  avatarFallbackUrl: 'https://i.pravatar.cc/150',
}));
