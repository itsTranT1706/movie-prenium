import { RoomJanitorService, STALE_EMPTY_ROOM_MS } from './room-janitor.service';

describe('RoomJanitorService', () => {
  it('deletes empty rooms older than the retention window', async () => {
    const repo = { deleteStaleEmptyRooms: jest.fn().mockResolvedValue(3) };
    const janitor = new RoomJanitorService(repo as any);
    const now = 10 * STALE_EMPTY_ROOM_MS;

    const removed = await janitor.sweep(now);

    expect(removed).toBe(3);
    expect(repo.deleteStaleEmptyRooms).toHaveBeenCalledWith(new Date(now - STALE_EMPTY_ROOM_MS));
  });

  it('never throws when the database call fails', async () => {
    const repo = { deleteStaleEmptyRooms: jest.fn().mockRejectedValue(new Error('db down')) };
    const janitor = new RoomJanitorService(repo as any);
    await expect(janitor.sweep(Date.now())).resolves.toBe(0);
  });
});
