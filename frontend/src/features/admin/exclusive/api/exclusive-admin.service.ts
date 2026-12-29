import BaseApiClient from '@/shared/lib/api/base-client';

/** A movie of the web's catalog. */
export interface CatalogMovie {
    id: string;
    slug: string | null;
    title: string;
    originalTitle?: string | null;
    posterUrl?: string | null;
    year?: number | null;
    /** Made from the CMS movie, so its details can be read from there again. */
    exclusiveOnly?: boolean;
}

export interface ExclusiveLink {
    id: string;
    movieId: string;
    isActive: boolean;
    movie: CatalogMovie;
}

export interface CmsMovieItem {
    id: string;
    slug: string;
    name: string;
    originName: string | null;
    year: number | null;
    posterUrl: string | null;
    hostedEpisodes: number;
    link: ExclusiveLink | null;
    /** Catalog movie with the same slug, when the CMS movie is not linked yet. */
    suggestion: CatalogMovie | null;
}

export interface CmsMoviePage {
    items: CmsMovieItem[];
    total: number;
    page: number;
    pageSize: number;
}

class ExclusiveAdminService extends BaseApiClient {
    list(page: number, search: string) {
        const query = new URLSearchParams({ page: String(page), ...(search && { search }) });
        return this.request<CmsMoviePage>(`/admin/exclusive/cms-movies?${query}`);
    }

    /** Without `movieId` the backend adds a new movie to the catalog. */
    link(input: { cmsMovieId: string; movieId?: string; createAnyway?: boolean }) {
        return this.request<ExclusiveLink>('/admin/exclusive', { method: 'POST', body: JSON.stringify(input) });
    }

    update(id: string, change: { isActive?: boolean; movieId?: string }) {
        return this.request<ExclusiveLink>(`/admin/exclusive/${id}`, { method: 'PATCH', body: JSON.stringify(change) });
    }

    /** Copies the details the CMS has now to the web's movie. */
    refreshFromCms(id: string) {
        return this.request<ExclusiveLink>(`/admin/exclusive/${id}/refresh`, { method: 'POST' });
    }

    remove(id: string) {
        return this.request(`/admin/exclusive/${id}`, { method: 'DELETE' });
    }
}

export const exclusiveAdminService = new ExclusiveAdminService();
