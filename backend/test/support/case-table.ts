import { writeFileSync } from 'fs';
import { join } from 'path';

/**
 * One attack case of the project report: what is expected, what came back and what the database holds afterwards. A 403
 * alone does not prove that nothing was written.
 */
interface Row {
  id: string;
  kind: 'Hợp lệ' | 'Vi phạm';
  action: string;
  expected: string;
  actual: string;
  data: string;
  passed: boolean;
}
export interface Outcome {
  ok: boolean;
  actual: string;
  data: string;
}
interface Reply {
  status: number;
  body: unknown;
}

export const http = ({ status, body }: Reply) => {
  const { code } = body as { code?: string };
  return `HTTP ${status}${code ? ` ${code}` : ''}`;
};
export const dataOf = <T>(res: { body: unknown }) => (res.body as { data: T }).data;

/** Declares cases as tests. With `CASES_OUT=<folder>` their table is saved there as [file]. */
export function caseTable(file: string) {
  const rows: Row[] = [];
  return {
    check: (id: string, kind: Row['kind'], action: string, expected: string, run: () => Promise<Outcome>) =>
      it(`${id} ${action}`, async () => {
        const { ok, actual, data } = await run();
        rows.push({ id, kind, action, expected, actual, data, passed: ok });
        expect({ id, actual, data, ok }).toMatchObject({ ok: true });
      }),
    save: () => {
      if (process.env.CASES_OUT) writeFileSync(join(process.env.CASES_OUT, file), JSON.stringify(rows, null, 1));
    },
  };
}
