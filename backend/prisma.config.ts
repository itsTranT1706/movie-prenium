import { defineConfig } from 'prisma/config';

/** With a config file the Prisma CLI no longer loads `.env` by itself: DATABASE_URL must be passed on purpose. */
export default defineConfig({ schema: 'prisma/schema' });
