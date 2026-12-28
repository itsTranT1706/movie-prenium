import { execFileSync } from 'child_process';
import { readFileSync } from 'fs';
import { join } from 'path';
import { parseEnv } from 'util';
import { assertLocalSettings } from './local-settings';

const ROOT = join(__dirname, '../..');
const example = parseEnv(readFileSync(join(ROOT, '.env.example'), 'utf8')) as Record<string, string>;

describe('npm run start:local', () => {
  it('loads its settings before Prisma reads the real `.env`', () => {
    const { scripts } = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')) as {
      scripts: Record<string, string>;
    };
    expect(scripts['start:local']).toMatch(/^ENV_FILE=\.env\.local .*--env-file \.env\.local\b/);
    // A `.env` with real values may lie next to this file. Whatever Prisma does with it, ours must stay.
    const changed = execFileSync(
      process.execPath,
      [
        '--env-file=.env.example',
        '-e',
        `const before = { ...process.env }; require('@prisma/client');
         console.log(Object.keys(before).filter((name) => process.env[name] !== before[name]).join())`,
      ],
      { cwd: ROOT, env: { PATH: process.env.PATH }, encoding: 'utf8' },
    );
    expect(changed.trim()).toBe('');
  });

  it('accepts the sample settings', () => {
    expect(() => assertLocalSettings({ ...example, ENV_FILE: '.env.local' }, example, example)).not.toThrow();
  });

  it.each(['DATABASE_URL', 'UPSTASH_REDIS_REST_URL', 'QDRANT_URL', 'B2_ENDPOINT'])(
    'refuses to start when %s leads to another machine, without printing where',
    (name) => {
      const env = { ...example, ENV_FILE: '.env.local', [name]: 'https://bob:secret@live.example.com:5432/x' };
      expect(() => assertLocalSettings(env, example, example)).toThrow(name);
      expect(() => assertLocalSettings(env, example, example)).not.toThrow(/live\.example|secret/);
    },
  );

  it('refuses a file that leaves a name out, because Prisma would fill it in from `.env`', () => {
    const { TELEGRAM_BOT_TOKEN: _, ...file } = example;
    expect(() => assertLocalSettings({ ...example, ENV_FILE: '.env.local' }, file, example)).toThrow(
      /TELEGRAM_BOT_TOKEN/,
    );
  });

  it('leaves every other way of starting alone', () => {
    expect(() => assertLocalSettings({ DATABASE_URL: 'postgresql://db.example.com/x' }, {}, example)).not.toThrow();
  });
});
