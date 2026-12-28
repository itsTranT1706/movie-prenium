import { toRoomCard, toRoomView } from './room.presenter';
import type { Room } from '../../domain/entities/room.entity';

const room = {
  id: 'r1',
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

  it('say when there is no password', () => {
    expect(toRoomView({ ...room, password: null }).hasPassword).toBe(false);
  });
});
