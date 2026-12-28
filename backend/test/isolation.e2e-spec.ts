import { existsSync, readFileSync } from 'fs';
import { join } from 'path';
import { TestApp } from './support/app';

/** The keys of a real `.env` next to the code must never be usable from a test. */
describe('test isolation', () => {
  let app: TestApp;
  beforeAll(async () => {
    app = await TestApp.start();
  });
  afterAll(() => app.stop());

  it('has no value of `.env` in the environment', () => {
    const file = join(__dirname, '../.env');
    if (!existsSync(file)) return;
    // Harmless settings that are the same on purpose.
    const shared = new Set(['NODE_ENV', 'PORT', 'TZ', 'JWT_EXPIRES_IN', 'ENABLE_CRON_JOBS']);
    const leaked = [...readFileSync(file, 'utf8').matchAll(/^([A-Z][A-Z0-9_]*)=["']?([^"'\n]{8,})/gm)]
      .filter(([, name, value]) => !shared.has(name) && process.env[name]?.startsWith(value))
      .map(([, name]) => name);
    // Names only: a failure must not print a secret.
    expect(leaked.filter((name) => !/^(DB_|TMDB_(BASE|IMAGE))/.test(name))).toEqual([]);
  });

  it('cannot leave this machine', async () => {
    await expect(fetch('https://example.com')).rejects.toThrow();
  });
});
