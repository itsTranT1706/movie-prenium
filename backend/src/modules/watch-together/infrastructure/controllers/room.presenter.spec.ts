import { toRoomCard, toRoomFor, toRoomView } from './room.presenter';
import type { Room } from '../../domain/entities/room.entity';

const room = {
  id: 'r1',
  ownerId: 'u1',
  movieId: 'phim',
  agoraChannelName: 'kenh',
  title: 'Phòng',
  password: '$2b$10$bam',
  participants: [{ userId: 'u1', socketId: 'ket-noi', role: 'OWNER' }],
} as unknown as Room;

describe('rooms as others see them', () => {
  it('never show the hash or a connection', () => {
    for (const shown of [toRoomView(room), toRoomCard(room)]) {
      expect(JSON.stringify(shown)).not.toMatch(/\$2b\$|ket-noi|"password"|socketId/);
      expect(shown.hasPassword).toBe(true);
    }
    expect(toRoomView(room).participants).toEqual([{ userId: 'u1', role: 'OWNER' }]);
    expect(room.password).toBe('$2b$10$bam');
  });

  it('tell nothing of the inside to those without the password', () => {
    for (const stranger of ['u9', undefined]) {
      expect(JSON.stringify(toRoomFor(stranger, room))).not.toMatch(/u1|phim|kenh|participants/);
      expect(toRoomFor(stranger, room)).toMatchObject({ id: 'r1', title: 'Phòng', hasPassword: true });
    }
  });

  it('show everything to the owner, to those inside and when there is no password', () => {
    const guest = { ...room, ownerId: 'u2' };
    for (const shown of [toRoomFor('u1', room), toRoomFor('u1', guest), toRoomFor('u9', { ...room, password: null })]) {
      expect(shown).toMatchObject({ movieId: 'phim', participants: [{ userId: 'u1' }] });
    }
  });

  it('say when there is no password', () => {
    expect(toRoomView({ ...room, password: null }).hasPassword).toBe(false);
  });
});
