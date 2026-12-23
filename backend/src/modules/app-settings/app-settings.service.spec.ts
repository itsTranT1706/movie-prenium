jest.mock('@/shared/infrastructure/prisma/prisma.service', () => ({ PrismaService: class {} }));

import { validate } from 'class-validator';
import { plainToInstance } from 'class-transformer';
import { AppSettingsService } from './app-settings.service';
import { DEFAULT_SETTINGS, SETTINGS_UPDATED } from './app-settings';
import { UpdateSettingsDto } from './update-settings.dto';

const mk = (rows: any[] = []) => {
  const prisma: any = {
    appSetting: { findMany: jest.fn(async () => rows), upsert: jest.fn((args: any) => args) },
    $transaction: jest.fn(async () => undefined),
  };
  const events: any = { emit: jest.fn() };
  return { prisma, events, service: new AppSettingsService(prisma, events) };
};

describe('AppSettingsService', () => {
  it('overlays stored values on the defaults, ignoring unknown keys and wrong types, and caches', async () => {
    const { service, prisma } = mk([
      { key: 'sessionDays', value: 7 },
      { key: 'allowSignup', value: 'no' },
      { key: 'other', value: 1 },
    ]);
    expect(await service.get()).toEqual({ ...DEFAULT_SETTINGS, sessionDays: 7 });
    await service.get();
    expect(prisma.appSetting.findMany).toHaveBeenCalledTimes(1);
  });

  it('falls back to the defaults when the table does not exist yet', async () => {
    const { service, prisma } = mk();
    prisma.appSetting.findMany.mockRejectedValue(new Error('relation "app_settings" does not exist'));
    expect(await service.get()).toEqual(DEFAULT_SETTINGS);
  });

  it('stores only the given known keys and announces the new values', async () => {
    const { service, prisma, events } = mk([{ key: 'pushEnabled', value: false }]);
    await service.update({ pushEnabled: false, hacked: 1 } as any, 'admin1');
    expect(prisma.$transaction.mock.calls[0][0]).toEqual([
      { where: { key: 'pushEnabled' }, create: { key: 'pushEnabled', value: false, updatedBy: 'admin1' }, update: { value: false, updatedBy: 'admin1' } },
    ]);
    expect(events.emit).toHaveBeenCalledWith(SETTINGS_UPDATED, { ...DEFAULT_SETTINGS, pushEnabled: false });
  });
});

describe('UpdateSettingsDto', () => {
  it.each([
    [{ backupChunkMb: 50 }, 1], [{ sessionDays: 0 }, 1], [{ sessionDays: 2.5 }, 1], [{ movieSyncSchedule: '1m' }, 1],
    [{ allowSignup: 'yes' }, 1], [{ backupChunkMb: 49, sessionDays: 90, backupSchedule: 'off' }, 0],
  ])('%j gives %i error(s)', async (body, count) => {
    expect(await validate(plainToInstance(UpdateSettingsDto, body))).toHaveLength(count);
  });
});
