import BaseApiClient from '@/shared/lib/api/base-client';

export interface SkipIntroData {
  id: string;
  movieId: string;
  movieTitle: string | null;
  moviePoster: string | null;
  episodeNumber: number | null;
  introStart: number;
  introEnd: number;
  status: string;
  contributorId: string | null;
  voteCount: number;
  upvotes: number;
  downvotes: number;
  createdAt: string;
  contributor: { id: string; name: string; email: string } | null;
}

class SkipIntroService extends BaseApiClient {
  async getSkipIntro(movieId: string, episode?: number) {
    const params = episode ? `?episode=${episode}` : '';
    return this.request<{ introStart: number; introEnd: number } | null>(
      `/movies/${movieId}/skip-intro${params}`
    );
  }

  async submit(data: { movieId: string; episodeNumber?: number; introStart: number; introEnd: number }) {
    return this.request<{ id: string }>('/skip-intro', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async vote(id: string, voteType: 'UPVOTE' | 'DOWNVOTE') {
    return this.request<{ success: boolean; data: { status: string } }>(`/skip-intro/${id}/vote`, {
      method: 'POST',
      body: JSON.stringify({ voteType }),
    });
  }

  async adminList(params?: { status?: string; movieId?: string }) {
    const query = new URLSearchParams();
    if (params?.status) query.set('status', params.status);
    if (params?.movieId) query.set('movieId', params.movieId);
    const qs = query.toString();
    return this.request<{ success: boolean; data: SkipIntroData[] }>(
      `/admin/skip-intro${qs ? '?' + qs : ''}`
    );
  }

  async approve(id: string) {
    return this.request<{ success: boolean; message: string }>(`/admin/skip-intro/${id}/approve`, {
      method: 'PATCH',
    });
  }

  async reject(id: string) {
    return this.request<{ success: boolean; message: string }>(`/admin/skip-intro/${id}/reject`, {
      method: 'PATCH',
    });
  }

  async upsert(data: { id?: string; movieId: string; episodeNumber?: number; introStart: number; introEnd: number }) {
    return this.request<{ success: boolean; data: any }>('/admin/skip-intro', {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async delete(id: string) {
    return this.request<{ success: boolean; message: string }>(`/admin/skip-intro/${id}`, {
      method: 'DELETE',
    });
  }

  async duplicate(id: string, data: { episodeNumber?: number; episodeNumbers?: number[] }) {
    return this.request<{ success: boolean; data: any; message?: string }>(`/admin/skip-intro/${id}/duplicate`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }
}

export const skipIntroService = new SkipIntroService();
export default SkipIntroService;
