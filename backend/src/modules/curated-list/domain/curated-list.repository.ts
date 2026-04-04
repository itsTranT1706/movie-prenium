import { CuratedList } from './curated-list.entity';

export const CURATED_LIST_REPOSITORY = 'CURATED_LIST_REPOSITORY';

export interface ICuratedListRepository {
    findAll(activeOnly?: boolean): Promise<CuratedList[]>;
    findByKey(key: string): Promise<CuratedList | null>;
    create(list: Partial<CuratedList>): Promise<CuratedList>;
    update(id: string, list: Partial<any>): Promise<CuratedList>;
    delete(id: string): Promise<void>;
    updateOrder(updates: { id: string; order: number }[]): Promise<void>;
}
