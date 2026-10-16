import { toSafeRoom } from './safe-room';

describe('toSafeRoom', () => {
  it('drops the password hash and per-socket identifiers', () => {
    const room = {
      id: 'r1',
      password: 'hash',
      participants: [{ userId: 'u1', socketId: 'abc', agoraUid: 5, role: 'OWNER' }],
    };
    const safe: any = toSafeRoom(room);
    expect(safe.password).toBeUndefined();
    expect(safe.participants[0].socketId).toBeUndefined();
    expect(safe.participants[0].userId).toBe('u1');
    expect(safe.participants[0].role).toBe('OWNER');
  });

  it('passes null through', () => {
    expect(toSafeRoom(null)).toBeNull();
  });

  it('does not mutate the input', () => {
    const room = { id: 'r1', password: 'h', participants: [{ socketId: 's' }] };
    toSafeRoom(room);
    expect(room.password).toBe('h');
    expect(room.participants[0].socketId).toBe('s');
  });
});
