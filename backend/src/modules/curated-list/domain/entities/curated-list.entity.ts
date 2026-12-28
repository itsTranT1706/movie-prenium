/** A row of the home page. */
export interface CuratedList {
  id: string;
  /** Clients ask for the row by this name. */
  key: string;
  title: string;
  layoutType: string;
  description: string | null;
  isActive: boolean;
  order: number;
  createdAt: Date;
  updatedAt: Date;
  moviesCount: number;
}

export type NewCuratedList = Pick<CuratedList, 'key' | 'title'> &
  Partial<Pick<CuratedList, 'layoutType' | 'description' | 'isActive' | 'order'>>;
export type CuratedListChanges = Partial<Omit<NewCuratedList, 'key'>>;
