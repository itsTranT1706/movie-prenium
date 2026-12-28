import * as Sentry from '@sentry/nestjs';
import { nodeProfilingIntegration } from '@sentry/profiling-node';

const SAMPLE_RATE = process.env.NODE_ENV === 'production' ? 0.1 : 1;

/** Must be the first import of main.ts. Does nothing without a DSN. */
if (process.env.SENTRY_DSN) {
  Sentry.init({
    dsn: process.env.SENTRY_DSN,
    environment: process.env.NODE_ENV,
    integrations: [nodeProfilingIntegration()],
    tracesSampleRate: SAMPLE_RATE,
    profilesSampleRate: SAMPLE_RATE,
    // Request bodies, cookies and addresses of users stay here.
    sendDefaultPii: false,
  });
}
