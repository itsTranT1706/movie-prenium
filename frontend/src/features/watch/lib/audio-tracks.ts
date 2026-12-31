import type Hls from 'hls.js';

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

/** Reports the sound tracks of a video and starts it with the one the viewer picked last time. */
export function watchAudio(hls: Hls, events: typeof Hls.Events, onAudio: (audio: AudioState) => void): void {
    const report = (current: number) => onAudio({
        tracks: hls.audioTracks.map((track) => ({ name: track.name, lang: track.lang, isDefault: track.default })),
        current,
    });
    // Chosen before any sound is loaded, so the video starts in the right language.
    hls.on(events.AUDIO_TRACKS_UPDATED, (_event, { audioTracks }) => {
        const wanted = pickAudio(
            audioTracks.map((track) => ({ name: track.name, lang: track.lang, isDefault: track.default })),
            savedAudio(),
        );
        if (wanted >= 0) hls.audioTrack = wanted;
        report(hls.audioTrack);
    });
    hls.on(events.AUDIO_TRACK_SWITCHING, (_event, { id }) => report(id));
}

export function saveAudio({ name, lang }: AudioChoice): void {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ name, lang }));
    } catch {
        // Storage is full or blocked: the choice lasts for this video only.
    }
}
