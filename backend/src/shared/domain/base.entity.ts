/** An entity is known by its id, whatever its other values are. */
export abstract class BaseEntity<T> {
  constructor(readonly id: T) {}
}
