import type { NewTopBanner, TopBanner, TopBannerChanges } from '../entities/top-banner.entity';

export interface TopBannerRepositoryPort {
  /** In the order they are shown. [visibleOnly] leaves out what is off and what points at a movie users may not open. */
  findAll(options: { visibleOnly: boolean }): Promise<TopBanner[]>;
  findById(id: string): Promise<TopBanner | null>;
  existsByExternalId(externalId: string): Promise<boolean>;
  create(banner: NewTopBanner): Promise<TopBanner>;
  update(id: string, changes: TopBannerChanges): Promise<TopBanner>;
  /** False when there is no such banner. */
  delete(id: string): Promise<boolean>;
  /** Puts the banners in the order of [ids]. */
  updateOrder(ids: string[]): Promise<void>;
}

export const TOP_BANNER_REPOSITORY = Symbol('TOP_BANNER_REPOSITORY');
