import type { ParticipantRole } from '../../domain';

export interface Seat {
  socketId: string;
  userId: string;
  roomId: string;
  role: ParticipantRole;
}

const personIn = ({ userId, roomId }: Pick<Seat, 'userId' | 'roomId'>) => `${roomId}:${userId}`;

/**
 * Which connection of this server sits in which room. A phone drops its connection all the time, so a seat is held for a
 * while: only when the person does not come back is it given up.
 */
export class RoomSeats {
  private readonly bySocket = new Map<string, Seat>();
  private readonly latest = new Map<string, Seat>();
  private readonly holds = new Map<string, NodeJS.Timeout>();

  constructor(private readonly holdMs: number) {}

  take(seat: Seat): void {
    this.cancelHold(seat);
    this.bySocket.set(seat.socketId, seat);
    this.latest.set(personIn(seat), seat);
  }

  /** The seat of a connection, if it is in [roomId]. */
  of(socketId: string, roomId?: string): Seat | undefined {
    const seat = this.bySocket.get(socketId);
    return seat && (roomId === undefined || seat.roomId === roomId) ? seat : undefined;
  }

  release(seat: Seat): void {
    this.cancelHold(seat);
    this.bySocket.delete(seat.socketId);
    if (this.latest.get(personIn(seat)) === seat) this.latest.delete(personIn(seat));
  }

  /** The connection dropped. [onGone] runs unless the person takes a seat in the room again in time. */
  hold(socketId: string, onGone: (seat: Seat) => void): void {
    const seat = this.bySocket.get(socketId);
    if (!seat) return;
    this.bySocket.delete(socketId);
    // An older connection of someone who has already come back with a new one.
    if (this.latest.get(personIn(seat)) !== seat) return;
    const timer = setTimeout(() => {
      this.release(seat);
      onGone(seat);
    }, this.holdMs);
    timer.unref();
    this.holds.set(personIn(seat), timer);
  }

  /** Rooms with someone connected to this server. */
  rooms(): Set<string> {
    return new Set([...this.bySocket.values()].map((seat) => seat.roomId));
  }

  clear(): void {
    for (const timer of this.holds.values()) clearTimeout(timer);
    this.holds.clear();
    this.bySocket.clear();
    this.latest.clear();
  }

  private cancelHold(seat: Seat): void {
    clearTimeout(this.holds.get(personIn(seat)));
    this.holds.delete(personIn(seat));
  }
}
