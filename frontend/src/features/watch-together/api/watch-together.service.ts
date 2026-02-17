import BaseApiClient from '@/shared/lib/api/base-client';

export interface CreateRoomDto {
    movieId: string;
    title: string;
    visibility: 'PUBLIC' | 'PRIVATE';
    password?: string;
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
}

export const watchTogetherService = new WatchTogetherService();
