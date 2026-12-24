import { TopBanner } from './top-banner.entity';

export const TOP_BANNER_REPOSITORY = Symbol('TOP_BANNER_REPOSITORY');

export interface TopBannerRepository {
  /** [visibleOnly] leaves out banners of a CMS-only movie that is switched off. */
  findAll(options?: { visibleOnly?: boolean }): Promise<TopBanner[]>;
  findById(id: string): Promise<TopBanner | null>;
  findByExternalId(externalId: string): Promise<TopBanner | null>;
  create(
    banner: Omit<TopBanner, 'id' | 'createdAt' | 'updatedAt' | 'movie'> & {
      movieId?: string | null;
    },
  ): Promise<TopBanner>;
  update(id: string, data: Partial<TopBanner>): Promise<TopBanner>;
  delete(id: string): Promise<void>;
}
