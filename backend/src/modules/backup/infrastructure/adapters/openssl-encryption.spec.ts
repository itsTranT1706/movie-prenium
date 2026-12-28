import { createDecipheriv, pbkdf2Sync } from 'crypto';
import { PassThrough, Readable } from 'stream';
import { pipeline } from 'stream/promises';
import { PBKDF2_ITERATIONS, createEncryptStream } from './openssl-encryption';

describe('createEncryptStream', () => {
  it('writes the openssl salted format and hides the content', async () => {
    const out = new PassThrough();
    const chunks: Buffer[] = [];
    out.on('data', (c) => chunks.push(c));
    await pipeline(Readable.from([Buffer.from('secret dump')]), await createEncryptStream('pass', out), out);
    const file = Buffer.concat(chunks);

    expect(file.subarray(0, 8).toString()).toBe('Salted__');
    expect(file.includes('secret')).toBe(false);

    const key = pbkdf2Sync('pass', file.subarray(8, 16), PBKDF2_ITERATIONS, 48, 'sha256');
    const decipher = createDecipheriv('aes-256-cbc', key.subarray(0, 32), key.subarray(32));
    expect(Buffer.concat([decipher.update(file.subarray(16)), decipher.final()]).toString()).toBe('secret dump');
  });
});
