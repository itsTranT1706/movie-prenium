/** Files on our own storage. A key is the path of a file in the bucket. */
export interface ObjectStoragePort {
  /** Returns the public address of the file. */
  put(key: string, body: Buffer | string, contentType: string): Promise<string>;
  exists(key: string): Promise<boolean>;
  readText(key: string): Promise<string>;
  delete(key: string): Promise<void>;
  /** The key behind a public address; null when it is not an address of a file. */
  keyOf(url: string): string | null;
}

export const OBJECT_STORAGE = Symbol('OBJECT_STORAGE');
