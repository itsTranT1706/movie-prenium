import { RunBackupUseCase } from './run-backup.use-case';

const MB = 1024 * 1024;

describe('RunBackupUseCase', () => {
  const setup = ({ size = 3, isConfigured = true } = {}) => {
    const content = Buffer.alloc(size * MB, 'x');
    const archive = {
      name: 'a',
      size: content.length,
      read: jest.fn(async (start: number, end: number) => content.subarray(start, end)),
      discard: jest.fn(async () => undefined),
    };
    const dumper = { dump: jest.fn(async (name: string) => ({ ...archive, name })) };
    const courier = { isConfigured, send: jest.fn(async (_: { name: string; data: Buffer; caption: string }) => {}) };
    const log = { start: jest.fn(async () => 'log1'), finish: jest.fn(async () => undefined) };
    const settings = { get: async () => ({ backupChunkMb: 5 }) };
    return { run: new RunBackupUseCase(dumper, courier, log, settings as any), archive, dumper, courier, log };
  };

  it('sends a small archive as one file and removes it here', async () => {
    const { run, courier, archive, log } = setup();
    expect(await run.execute('test')).toBe(true);
    expect(courier.send).toHaveBeenCalledTimes(1);
    expect(courier.send.mock.calls[0][0].name).toMatch(/^phephim_db_.*\.sql\.gz\.enc$/);
    expect(archive.discard).toHaveBeenCalled();
    expect(log.finish).toHaveBeenCalledWith('log1', { durationMs: expect.any(Number) });
  });

  it('cuts a large one into parts that join to the same file', async () => {
    const { run, courier } = setup({ size: 12 });
    await run.execute('test');
    const files = courier.send.mock.calls.map(([file]) => file);
    expect(files.map((file) => file.data.length / MB)).toEqual([5, 5, 2]);
    expect(files.map((file) => file.name.slice(-8))).toEqual(['.part001', '.part002', '.part003']);
  });

  it('removes the archive and records the failure when it cannot be sent', async () => {
    const { run, courier, archive, log } = setup();
    courier.send.mockRejectedValueOnce(new Error('Telegram answered 413'));
    expect(await run.execute('test')).toBe(false);
    expect(archive.discard).toHaveBeenCalled();
    expect(log.finish).toHaveBeenCalledWith('log1', expect.objectContaining({ error: expect.any(String) }));
  });

  it('dumps nothing when there is nowhere to send it, and runs once at a time', async () => {
    const off = setup({ isConfigured: false });
    expect(await off.run.execute('test')).toBe(false);
    expect(off.dumper.dump).not.toHaveBeenCalled();
    const { run, dumper } = setup();
    expect(await Promise.all([run.execute('a'), run.execute('b')])).toEqual([true, false]);
    expect(dumper.dump).toHaveBeenCalledTimes(1);
  });
});
