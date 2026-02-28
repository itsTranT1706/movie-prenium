// Backward-compatible re-exports from the unified MoviesFilterPage component.
// MoviesFilterPageSimple and MoviesUnifiedPage have been consolidated.
export { MoviesFilterPage } from './movies-filter-page';
export type { MoviesFilterPageProps } from './movies-filter-page';

/** @deprecated Use MoviesFilterPage instead */
export { MoviesFilterPage as MoviesFilterPageSimple } from './movies-filter-page';

/** @deprecated Use MoviesFilterPage with apiEndpoint prop instead */
export { MoviesFilterPage as MoviesUnifiedPage } from './movies-filter-page';
