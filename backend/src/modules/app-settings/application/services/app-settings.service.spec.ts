import { validate } from 'class-validator';
import { plainToInstance } from 'class-transformer';
import { AppSettingsService } from './app-settings.service';
import { DEFAULT_SETTINGS, SETTINGS_UPDATED } from '../../domain';
import { UpdateSettingsDto } from '../dto/update-settings.dto';

const mk = (rows: any[] = []) => {
  const repository: any = { findAll: jest.fn(async () => rows), save: jest.fn() };
  const events: any = { emit: jest.fn() };
  return { repository, events, service: new AppSettingsService(repository, events) };
};

describe('AppSettingsService', () => {
  it('overlays stored values on the defaults, ignoring unknown keys and wrong types, and caches', async () => {
    const { service, repository } = mk([
      { key: 'sessionDays', value: 7 },
      { key: 'allowSignup', value: 'no' },
      { key: 'other', value: 1 },
    ]);
    expect(await service.get()).toEqual({ ...DEFAULT_SETTINGS, sessionDays: 7 });
    await service.get();
    expect(repository.findAll).toHaveBeenCalledTimes(1);
  });

  it('falls back to the defaults when the table does not exist yet', async () => {
    const { service, repository } = mk();
    repository.findAll.mockRejectedValue(new Error('relation "app_settings" does not exist'));
    expect(await service.get()).toEqual(DEFAULT_SETTINGS);
  });

  it('stores only the given known keys and announces the new values', async () => {
    const { service, repository, events } = mk([{ key: 'pushEnabled', value: false }]);
    await service.update({ pushEnabled: false, hacked: 1 } as any, 'admin1');
    expect(repository.save).toHaveBeenCalledWith({ pushEnabled: false }, 'admin1');
    expect(events.emit).toHaveBeenCalledWith(SETTINGS_UPDATED, { ...DEFAULT_SETTINGS, pushEnabled: false });
  });
});

describe('UpdateSettingsDto', () => {
  it.each([
    [{ backupChunkMb: 50 }, 1],
    [{ sessionDays: 0 }, 1],
    [{ sessionDays: 2.5 }, 1],
    [{ movieSyncSchedule: '1m' }, 1],
    [{ allowSignup: 'yes' }, 1],
    [{ backupChunkMb: 49, sessionDays: 90, backupSchedule: 'off' }, 0],
  ])('%j gives %i error(s)', async (body, count) => {
    expect(await validate(plainToInstance(UpdateSettingsDto, body))).toHaveLength(count);
  });
});
