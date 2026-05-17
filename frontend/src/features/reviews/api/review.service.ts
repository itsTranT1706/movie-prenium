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
    excerpt: string | null;
    categories: ReviewCategory[];
    sectionId: string | null;
    section?: any;
    author: string;
    createdAt: string;
}

class ReviewService extends BaseApiClient {
    async getCategories() {
        return this.request<{ success: boolean; data: ReviewCategory[] }>('/reviews/categories');
    }

    async getReviewsByCategory(categorySlug: string, page = 1, limit = 10) {
        return this.request<{ 
            success: boolean; 
            data: ReviewPost[];
            pagination: { total: number; page: number; totalPages: number; limit: number }
        }>(`/reviews/category/${categorySlug}?page=${page}&limit=${limit}`);
    }

    async getCategorySections(categorySlug: string) {
        return this.request<{ success: boolean; data: any[] }>(`/reviews/category/${categorySlug}/sections`);
    }

    async getReviewDetail(slug: string) {
        return this.request<{ 
            success: boolean; 
            data: { post: ReviewPost; movieData?: any } 
        }>(`/reviews/${slug}`);
    }

    // --- Admin Methods ---

    async createReview(data: any) {
        return this.request<{ success: boolean; data: ReviewPost }>('/admin/reviews', {
            method: 'POST',
            body: JSON.stringify(data),
        });
    }

    async updateReview(id: string, data: any) {
        return this.request<{ success: boolean; data: ReviewPost }>(`/admin/reviews/${id}`, {
            method: 'PUT',
            body: JSON.stringify(data),
        });
    }

    async createCategory(data: any) {
        return this.request<{ success: boolean; data: ReviewCategory }>('/admin/reviews/categories', {
            method: 'POST',
            body: JSON.stringify(data),
        });
    }

    async updateCategory(id: string, data: any) {
        return this.request<{ success: boolean; data: ReviewCategory }>(`/admin/reviews/categories/${id}`, {
            method: 'PUT',
            body: JSON.stringify(data),
        });
    }

    async deleteCategory(id: string) {
        return this.request<{ success: boolean }> (`/admin/reviews/categories/${id}`, {
            method: 'DELETE',
        });
    }

    async uploadImage(file: File) {
        const formData = new FormData();
        formData.append('image', file);
        return this.request<{ success: boolean; data: { url: string } }>('/images/upload', {
            method: 'POST',
            body: formData,
        });
    }
}

export const reviewService = new ReviewService();
export default ReviewService;
