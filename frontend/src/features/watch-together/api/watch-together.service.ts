import BaseApiClient from '@/shared/lib/api/base-client';

export interface CreateRoomDto {
    movieId: string;
    title: string;
    visibility: 'PUBLIC' | 'PRIVATE';
    password?: string;
    posterUrl?: string;
    backdropUrl?: string;
    currentEpisode?: number;
    serverIndex?: number;
}

class WatchTogetherService extends BaseApiClient {
    constructor() {
        super();
    }

    async createRoom(data: CreateRoomDto) {
        return this.request<any>('/watch-together/rooms', {
            method: 'POST',
            body: JSON.stringify(data),
        });
    }

    async getRoom(id: string) {
        return this.get<any>(`/watch-together/rooms/${id}`);
    }

    async getMyRooms(limit: number = 20) {
        return this.get<any[]>(`/watch-together/my-rooms?limit=${limit}`);
    }

    async getRoomByCode(code: string) {
        return this.get<any>(`/watch-together/rooms/code/${code}`);
    }

    async deleteRoom(id: string) {
        return this.request<any>(`/watch-together/rooms/${id}`, {
            method: 'DELETE',
        });
    }
}

export const watchTogetherService = new WatchTogetherService();
