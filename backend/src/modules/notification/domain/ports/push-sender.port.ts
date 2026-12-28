import type { NotificationContent } from '../entities/notification.entity';

export type PushMessage = NotificationContent & { id: string };

/** Reaches phones whose app is closed. */
export interface PushSenderPort {
  /** False without credentials: nothing is sent then. */
  readonly isEnabled: boolean;
  /** Returns the tokens that will never work again: the app was removed or its data cleared. */
  send(messages: (PushMessage & { token: string })[]): Promise<string[]>;
  sendToEveryone(message: PushMessage): Promise<void>;
}

export const PUSH_SENDER = Symbol('PUSH_SENDER');
