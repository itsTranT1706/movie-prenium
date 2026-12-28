import { RoomSeats, Seat } from './room-seats';

const seat = (socketId: string, roomId = 'r', userId = 'u'): Seat => ({ socketId, roomId, userId, role: 'VIEWER' });

describe('RoomSeats', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());
  const setup = () => ({ seats: new RoomSeats(15_000), gone: jest.fn() });

  it('knows the room of a connection and no other', () => {
    const { seats } = setup();
    seats.take(seat('s1'));
    expect(seats.of('s1', 'r')).toMatchObject({ userId: 'u' });
    expect(seats.of('s1', 'another')).toBeUndefined();
    expect(seats.of('s2')).toBeUndefined();
  });

  it('gives a dropped seat up only after the wait', () => {
    const { seats, gone } = setup();
    seats.take(seat('s1'));
    seats.hold('s1', gone);
    jest.advanceTimersByTime(14_999);
    expect(gone).not.toHaveBeenCalled();
    jest.advanceTimersByTime(1);
    expect(gone).toHaveBeenCalledTimes(1);
    expect(seats.rooms().size).toBe(0);
  });

  it('keeps the seat of someone who came back', () => {
    const { seats, gone } = setup();
    seats.take(seat('s1'));
    seats.hold('s1', gone);
    seats.take(seat('s2'));
    jest.advanceTimersByTime(60_000);
    expect(gone).not.toHaveBeenCalled();
  });

  it('ignores the end of an old connection when a newer one is open', () => {
    const { seats, gone } = setup();
    seats.take(seat('s1'));
    seats.take(seat('s2'));
    seats.hold('s1', gone);
    jest.advanceTimersByTime(60_000);
    expect(gone).not.toHaveBeenCalled();
    expect(seats.of('s2')).toBeDefined();
  });

  it('holds seats in two rooms apart', () => {
    const { seats, gone } = setup();
    seats.take(seat('s1', 'a'));
    seats.take(seat('s2', 'b'));
    seats.hold('s1', gone);
    jest.advanceTimersByTime(60_000);
    expect(gone).toHaveBeenCalledWith(expect.objectContaining({ roomId: 'a' }));
    expect(seats.rooms()).toEqual(new Set(['b']));
  });
});
