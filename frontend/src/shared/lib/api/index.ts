export * from './client';
export { default as WatchHistoryService, type WatchHistoryItem } from '@/features/movies/api/watch-history.service';
// `./server` is imported by path only: it reads the request's cookies, which client bundles cannot contain.
export { default as BaseApiClient } from './base-client';
