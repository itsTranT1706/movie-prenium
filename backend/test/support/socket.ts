import { io, Socket } from 'socket.io-client';
import { TestApp, TestUser } from './app';

export interface SocketError {
  message: string;
  code: number;
  reason?: string;
}

/** A client of `/watch-together` that remembers every event it received. */
export class RoomClient {
  readonly events: { name: string; data: unknown }[] = [];
  private constructor(readonly socket: Socket) {
    socket.onAny((name: string, data: unknown) => this.events.push({ name, data }));
    socket.on('disconnect', () => this.events.push({ name: 'disconnect', data: null }));
  }

  static async connect(app: TestApp, user: Pick<TestUser, 'token'> | null): Promise<RoomClient> {
    const client = new RoomClient(
      io(`${app.url}/watch-together`, {
        transports: ['websocket'],
        auth: user ? { token: user.token } : {},
        reconnection: false,
        forceNew: true,
      }),
    );
    await new Promise<void>((ok, fail) => {
      client.socket.once('connect', ok);
      client.socket.once('connect_error', fail);
    });
    return client;
  }

  /** The first event called [name], including one that has already arrived. */
  async next<T = unknown>(name: string, timeoutMs = 3000): Promise<T> {
    return (await this.nextOf([name], timeoutMs)).data as T;
  }

  /** Whichever of [names] comes first. One waiter only: two would take events from each other. */
  async nextOf(names: string[], timeoutMs = 3000): Promise<{ name: string; data: unknown }> {
    const deadline = Date.now() + timeoutMs;
    for (;;) {
      const found = this.events.findIndex((e) => names.includes(e.name));
      if (found >= 0) return this.events.splice(found, 1)[0];
      if (Date.now() > deadline) {
        const seen = this.events.map((e) => e.name).join(', ') || 'nothing';
        throw new Error(`No ${names.join(' or ')} in ${timeoutMs} ms, got: ${seen}`);
      }
      await new Promise((r) => setTimeout(r, 10));
    }
  }

  async join(roomId: string, password?: string) {
    this.socket.emit('joinRoom', { roomId, password });
    const { name, data } = await this.nextOf(['joinedRoom', 'error']);
    return name === 'joinedRoom'
      ? { joined: true as const, data: data as { room: { id: string } } }
      : { joined: false as const, error: data as SocketError };
  }

  count(name: string): number {
    return this.events.filter((e) => e.name === name).length;
  }

  close(): void {
    this.socket.disconnect();
  }
}

export const settle = (ms = 250) => new Promise((r) => setTimeout(r, ms));
