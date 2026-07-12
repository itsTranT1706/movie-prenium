export interface Participant {
    id: string;
    userId: string;
    roomId: string;
    role: string;
    agoraUid?: number;
    user: {
        name: string;
        avatar: string;
    };
}

export interface Message {
    id: string;
    userId: string;
    content: string;
    type: string;
    createdAt: Date;
    user?: {
        name: string;
        avatar: string;
    };
}

export interface TimelineState {
    state: 'playing' | 'paused';
    videoTime: number;
    serverTime: number;
    playbackRate: number;
}

export interface PlaybackControl {
    action: 'PLAY' | 'PAUSE' | 'SEEK' | 'SYNC';
    state: 'playing' | 'paused';
    videoTime: number;
    serverTime: number;
    playbackRate: number;
}