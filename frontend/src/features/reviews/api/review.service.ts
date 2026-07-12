import BaseApiClient from '@/shared/lib/api/base-client';

export interface ReviewCategory {
    id: string;
    name: string;
    slug: string;
    color?: string;
}

export interface ReviewPost {
    id: string;
    title: string;
    slug: string;
    content: string;
    thumbnail: string | null;
    backdrop: string | null;
    logoUrl: string | null;
    color: string | null;
    movieSlug?: string;  
    tmdbId?: number;
    authorId?: string;
    isFeatured?: boolean;
    excerpt: string | null;
    category?: string;
    categories: ReviewCategory[];
    sectionId: string | null;
    section?: any;
    author: string;
    createdAt: string;
}

class ReviewService extends BaseApiClient {
    async getCategories() {
        return this.request<ReviewCategory[]>('/reviews/categories');
    }

    async getReviewsByCategory(categorySlug: string, page = 1, limit = 10) {
        return this.request<ReviewPost[]>(`/reviews/category/${categorySlug}?page=${page}&limit=${limit}`);
    }

    async getCategorySections(categorySlug: string) {
        return this.request<any[]>(`/reviews/category/${categorySlug}/sections`);
    }

    async getReviewDetail(slug: string) {
        return this.request<{ post: ReviewPost; movieData?: any }>(`/reviews/${slug}`);
    }

    // --- Admin Methods ---

    async createReview(data: any) {
        return this.request<ReviewPost>('/admin/reviews', {
            method: 'POST',
            body: JSON.stringify(data),
        });
    }

    async updateReview(id: string, data: any) {
        return this.request<ReviewPost>(`/admin/reviews/${id}`, {
            method: 'PUT',
            body: JSON.stringify(data),
        });
    }

    async createCategory(data: any) {
        return this.request<ReviewCategory>('/admin/reviews/categories', {
            method: 'POST',
            body: JSON.stringify(data),
        });
    }

    async updateCategory(id: string, data: any) {
        return this.request<ReviewCategory>(`/admin/reviews/categories/${id}`, {
            method: 'PUT',
            body: JSON.stringify(data),
        });
    }

    async deleteCategory(id: string) {
        return this.request<any>(`/admin/reviews/categories/${id}`, {
            method: 'DELETE',
        });
    }

    async uploadImage(file: File, folder?: string) {
        const formData = new FormData();
        formData.append('image', file);
        if (folder) {
            formData.append('folder', folder);
        }
        return this.request<{ url: string }>('/images/upload', {
            method: 'POST',
            body: formData,
        });
    }
}

export const reviewService = new ReviewService();
export default ReviewService;
