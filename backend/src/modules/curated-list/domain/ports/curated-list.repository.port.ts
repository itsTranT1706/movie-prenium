import type { CuratedList, CuratedListChanges, NewCuratedList } from '../entities/curated-list.entity';

export interface CuratedListRepositoryPort {
  /** In the order they are shown. */
  findAll(options: { activeOnly: boolean }): Promise<CuratedList[]>;
  existsByKey(key: string): Promise<boolean>;
  create(list: NewCuratedList): Promise<CuratedList>;
  /** Null when there is no such list. */
  update(id: string, changes: CuratedListChanges): Promise<CuratedList | null>;
  /** False when there is no such list. */
  delete(id: string): Promise<boolean>;
  updateOrder(updates: { id: string; order: number }[]): Promise<void>;
}

export const CURATED_LIST_REPOSITORY = Symbol('CURATED_LIST_REPOSITORY');
