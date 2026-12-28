/** Store-neutral description of a list/search request over the catalog. */
export interface CatalogQuery {
  /** Free text over title, original title and slug (accent- and case-insensitive). */
  text?: string;
  /** Genre slugs; a movie must have ALL of them. */
  genres?: string[];
  /** Country slugs; a movie must have ANY of them. */
  countries?: string[];
  /** Site list type: phim-bo | phim-le | hoat-hinh | tv-shows | phim-vietsub | phim-thuyet-minh | phim-long-tieng. Unknown values are ignored. */
  type?: string;
  yearFrom?: number;
  yearTo?: number;
  /** vietsub | thuyet-minh | long-tieng (any of them). */
  languages?: string[];
  /** 1-based */
  page: number;
  limit: number;
}

export interface CatalogPage<T> {
  items: T[];
  total: number;
  page: number;
  totalPages: number;
}
