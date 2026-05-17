import BaseApiClient from '@/shared/lib/api/base-client';

export interface ReviewSection {
  id: string;
  name: string;
  slug: string;
  layoutType: string;
  order: number;
  isActive: boolean;
  categoryId: string;
  backgroundColor?: string;
  posts?: any[];
}

class ReviewSectionService extends BaseApiClient {
  async getSectionsByCategory(categorySlug: string) {
    return this.request<{ success: boolean; data: ReviewSection[] }>(`/reviews/category/${categorySlug}/sections`);
  }

  async getSectionById(id: string) {
    return this.request<{ success: boolean; data: ReviewSection }>(`/reviews/sections/${id}`);
  }

  // Admin Methods
  async getAdminSections(categorySlug: string) {
    return this.request<{ success: boolean; data: ReviewSection[] }>(`/admin/reviews/sections?categorySlug=${categorySlug}`);
  }

  async createSection(data: { name: string; categorySlug: string; layoutType: string }) {
    return this.request<{ success: boolean; data: ReviewSection }>('/admin/reviews/sections', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateSection(id: string, data: Partial<ReviewSection>) {
    return this.request<{ success: boolean; data: ReviewSection }>(`/admin/reviews/sections/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteSection(id: string) {
    return this.request<{ success: boolean }>((`/admin/reviews/sections/${id}`), {
      method: 'DELETE',
    });
  }

  async reorderSections(orders: { id: string; order: number }[]) {
    return this.request<{ success: boolean }>('/admin/reviews/sections/reorder', {
      method: 'PATCH',
      body: JSON.stringify({ orders }),
    });
  }
}

export const reviewSectionService = new ReviewSectionService();
export default ReviewSectionService;
