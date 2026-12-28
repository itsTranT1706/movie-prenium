export interface AudioTrack {
    name: string;
    lang?: string;
    isDefault: boolean;
}

export interface AudioState {
    tracks: AudioTrack[];
    /** Index in `tracks`; -1 until the video has chosen. */
    current: number;
}

export type AudioChoice = Pick<AudioTrack, 'name' | 'lang'>;

export const NO_AUDIO: AudioState = { tracks: [], current: -1 };

const STORAGE_KEY = 'phephim_audio';

/**
 * The track that fits what the viewer chose last time: the same one, else the same language (the default one first, as
 * a film can have both a dub and a voice-over). -1 leaves the choice to the video.
 */
export function pickAudio(tracks: AudioTrack[], choice: AudioChoice | null): number {
    if (!choice) return -1;
    const same = tracks.findIndex((track) => track.name === choice.name && track.lang === choice.lang);
    if (same >= 0 || !choice.lang) return same;
    const main = tracks.findIndex((track) => track.lang === choice.lang && track.isDefault);
    return main >= 0 ? main : tracks.findIndex((track) => track.lang === choice.lang);
}

export function savedAudio(): AudioChoice | null {
    try {
        const choice = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null');
        return typeof choice?.name === 'string' ? choice : null;
    } catch {
        return null;
    }
}

export function saveAudio({ name, lang }: AudioChoice): void {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ name, lang }));
    } catch {
        // Storage is full or blocked: the choice lasts for this video only.
    }
}
