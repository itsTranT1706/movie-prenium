import { Cipher, createCipheriv, pbkdf2, randomBytes } from 'crypto';
import { Writable } from 'stream';
import { promisify } from 'util';

export const PBKDF2_ITERATIONS = 600_000;

/**
 * Encrypts in the format of the `openssl` command line, so a backup can be opened without this code:
 *   openssl enc -d -aes-256-cbc -pbkdf2 -iter 600000 -pass env:BACKUP_ENCRYPTION_KEY -in X.sql.gz.enc | gunzip > X.sql
 * The header (`Salted__` + salt) is written to [destination] first; pipe the returned cipher into the same stream.
 */
export async function createEncryptStream(passphrase: string, destination: Writable): Promise<Cipher> {
  const salt = randomBytes(8);
  const derived = await promisify(pbkdf2)(passphrase, salt, PBKDF2_ITERATIONS, 48, 'sha256');
  destination.write(Buffer.concat([Buffer.from('Salted__'), salt]));
  return createCipheriv('aes-256-cbc', derived.subarray(0, 32), derived.subarray(32));
}
