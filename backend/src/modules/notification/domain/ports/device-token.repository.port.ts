export interface DeviceTokenRepositoryPort {
  /** A token moves to whoever signed in last on that device. */
  save(userId: string, token: string, platform: string): Promise<void>;
  delete(userId: string, token: string): Promise<void>;
  deleteMany(tokens: string[]): Promise<void>;
  findByUsers(userIds: string[]): Promise<{ userId: string; token: string }[]>;
}

export const DEVICE_TOKEN_REPOSITORY = Symbol('DEVICE_TOKEN_REPOSITORY');
