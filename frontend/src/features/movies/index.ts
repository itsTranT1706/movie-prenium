// Movies feature barrel export
export { MovieCard, MovieRow } from '@/shared/components/ui';
export { MoviesGrid } from './components/movies-grid';
export { MoviePagination } from './components/movie-pagination';
export { FilterSidebar } from './components/filter-sidebar';
export type { FilterState } from '@/shared/constants/filter-options';
export { MobileFilterDrawer } from './components/mobile-filter-drawer';
export { MoviesFilterPage } from './components/movies-filter-page';
export { MoviesUnifiedPage, MoviesFilterPageSimple } from './components/movies-filter-page-simple';
export { MoviesPageClient } from './components/movies-page-client';
export { MovieDetailClient } from './components/movie-detail-client';
export { ShortsCarousel } from './components/shorts-carousel';


// API services
export { movieService } from './api/movie.service';
export { favoriteService } from './api/favorite.service';
export { watchHistoryService } from './api/watch-history.service';
export type { WatchHistoryItem } from './api/watch-history.service';
