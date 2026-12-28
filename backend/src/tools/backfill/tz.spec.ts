import { execFileSync } from 'child_process';
import { join } from 'path';

describe('tz', () => {
  // jest sandboxes `process`, so this must run in a real Node process started in a non-UTC zone.
  it('forces UTC in a real process even when the machine is in another zone', () => {
    const out = execFileSync(
      process.execPath,
      [
        '-r',
        'ts-node/register/transpile-only',
        '-e',
        `require(${JSON.stringify(join(__dirname, 'tz'))}); console.log(new Date(2020, 0, 1).getTimezoneOffset(), process.env.TZ)`,
      ],
      { env: { ...process.env, TZ: 'Asia/Ho_Chi_Minh' }, cwd: join(__dirname, '..', '..', '..') },
    )
      .toString()
      .trim();
    expect(out).toBe('0 UTC');
  });
});
