import { Client } from 'pg';

export const print = (line: string) => void process.stdout.write(`${line}\n`);
export const complain = (line: string) => void process.stderr.write(`${line}\n`);

/** A database on this machine has no TLS. */
export const isLocal = (databaseUrl: string) => /@(localhost|127\.0\.0\.1)(:|\/)/.test(databaseUrl);

export async function connect(connectionString: string): Promise<Client> {
  const db = new Client({ connectionString, ssl: isLocal(connectionString) ? false : { rejectUnauthorized: false } });
  await db.connect();
  return db;
}

export function run(main: () => Promise<void>): void {
  main().catch((error: Error) => {
    complain(error.message);
    process.exitCode = 1;
  });
}
