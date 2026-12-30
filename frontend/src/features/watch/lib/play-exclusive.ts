import Hls from 'hls.js';
import { exclusiveService, type ExclusivePlayback } from '../api/exclusive.service';
import { NO_AUDIO, pickAudio, savedAudio, type AudioState } from './audio-tracks';
import { DRM_UNSUPPORTED, ExclusiveRecovery, playbackErrorMessage, type PlaybackFailure } from './exclusive-recovery';
import { loadPreview, type PreviewTile } from './timeline-preview';
import { levelsAbove, NO_QUALITY, watchQuality, type QualityState } from './video-quality';
import { openThroughTunnel } from './tunnel';

/** A video on our own servers. */
export interface ExclusiveSource {
    slug: string;
    sourceId: string;
}

interface Options {
    video: HTMLVideoElement;
    source: ExclusiveSource;
    /** Seconds to start from. */
    startAt: number;
    autoplay: boolean;
    onHls(hls: Hls | null): void;
    onReady(): void;
    onError(message: string): void;
    /** The video is about to be unloaded: where it was, so a retry or another server can go on from there. */
    onSuspend(at: number, playing: boolean): void;
    /** The account code to show over the picture; null for a video without DRM. */
    onWatermark(code: string | null): void;
    /** The sound tracks and the one playing. Always empty where Safari plays the video itself. */
    onAudio(audio: AudioState): void;
    /** The pictures for the timeline; empty for a video without them. */
    onPreview(tiles: PreviewTile[]): void;
    onQuality(quality: QualityState): void;
}

const WIDEVINE = 'com.widevine.alpha';
const TOKEN_MARGIN_MS = 15_000;

async function supportsWidevine(): Promise<boolean> {
    try {
        await navigator.requestMediaKeySystemAccess(WIDEVINE, [
            { initDataTypes: ['cenc'], videoCapabilities: [{ contentType: 'video/mp4; codecs="avc1.4d401f"' }] },
        ]);
        return true;
    } catch {
        return false;
    }
}

const kindOf = (type: string): PlaybackFailure['kind'] => {
    if (type === Hls.ErrorTypes.NETWORK_ERROR) return 'network';
    if (type === Hls.ErrorTypes.MEDIA_ERROR) return 'media';
    if (type === Hls.ErrorTypes.KEY_SYSTEM_ERROR) return 'key';
    return 'other';
};

/**
 * Plays a self-hosted video. The link and the DRM token are asked for right before playing and again when they expire,
 * continuing from the same second. There is no ad filter: these playlists have no ads. Returns a function that stops.
 */
export function playExclusive({ video, source, startAt, autoplay, onHls, onReady, onError, onSuspend, onWatermark, onAudio, onPreview, onQuality }: Options): () => void {
    const recovery = new ExclusiveRecovery();
    let stopped = false;
    let hls: Hls | null = null;
    let listeners = new AbortController();
    // The element forgets both when hls.js is destroyed.
    let at = startAt;
    let playing = autoplay;

    const release = () => {
        if (video.currentTime > 0) {
            at = video.currentTime;
            playing = !video.paused;
        }
        listeners.abort();
        listeners = new AbortController();
        hls?.destroy();
        hls = null;
        onHls(null);
    };

    const fail = (message: string) => {
        if (stopped) return;
        release();
        onSuspend(at, playing);
        onError(message);
    };

    const refresh = () => {
        release();
        onSuspend(at, playing);
        void load();
    };

    async function load() {
        const response = await exclusiveService.getPlayback(source.slug, source.sourceId);
        if (stopped) return;
        if (!response.success || !response.data) return fail(playbackErrorMessage(response.status));
        const data = response.data;
        if (data.drm && !(Hls.isSupported() && (await supportsWidevine()))) return fail(DRM_UNSUPPORTED);
        if (stopped) return;

        onWatermark(data.watermark);
        // Again after every new link: the pictures open with its signature.
        const { signal } = listeners;
        void loadPreview(data.url, signal).then((tiles) => { if (!signal.aborted) onPreview(tiles); });
        const ready = () => {
            onReady();
            if (playing) video.play().catch(() => { /* the browser wants a click first */ });
        };

        video.addEventListener('timeupdate', () => recovery.played(video.currentTime), { signal: listeners.signal });
        if (Hls.isSupported()) startHls(data, ready);
        else startNative(data, ready);
    }

    function startHls(data: ExclusivePlayback, ready: () => void) {
        let drm = data.drm;
        const player = new Hls({
            enableWorker: true,
            startLevel: -1,
            startPosition: at > 0 ? at : -1,
            xhrSetup: openThroughTunnel,
            ...(drm && {
                emeEnabled: true,
                drmSystems: { [WIDEVINE]: { licenseUrl: drm.licenseUrl } },
                licenseXhrSetup: async (xhr: XMLHttpRequest, url: string) => {
                    // The token lives 5 minutes and a license can be asked for later, e.g. after a long pause.
                    if (drm && Date.parse(drm.expiresAt) - Date.now() < TOKEN_MARGIN_MS) {
                        const fresh = await exclusiveService.getPlayback(source.slug, source.sourceId);
                        drm = fresh.data?.drm ?? drm;
                    }
                    xhr.open('POST', url, true);
                    xhr.setRequestHeader('X-AxDRM-Message', drm!.token);
                },
            }),
        });
        hls = player;
        onHls(player);
        // The license has no key for these. hls.js opens Widevine in software, so the browser counts as L3 whatever the machine can do.
        const max = drm?.maxQuality?.l3;
        if (max) player.on(Hls.Events.MANIFEST_PARSED, () => levelsAbove(player.levels, max).forEach((level) => player.removeLevel(level)));
        watchQuality(player, Hls.Events, onQuality);
        const handle = (failure: PlaybackFailure) => {
            switch (recovery.next(failure)) {
                case 'restart': return player.startLoad();
                case 'recover': return player.recoverMediaError();
                case 'refresh': return refresh();
                case 'fail': return fail('Không phát được video này');
            }
        };
        player.on(Hls.Events.MANIFEST_PARSED, ready);
        const showAudio = (current: number) => onAudio({
            tracks: player.audioTracks.map((track) => ({ name: track.name, lang: track.lang, isDefault: track.default })),
            current,
        });
        // Chosen before any sound is loaded, so the video starts in the right language.
        player.on(Hls.Events.AUDIO_TRACKS_UPDATED, (_event, { audioTracks }) => {
            const wanted = pickAudio(
                audioTracks.map((track) => ({ name: track.name, lang: track.lang, isDefault: track.default })),
                savedAudio(),
            );
            if (wanted >= 0) player.audioTrack = wanted;
            showAudio(player.audioTrack);
        });
        player.on(Hls.Events.AUDIO_TRACK_SWITCHING, (_event, { id }) => showAudio(id));
        player.on(Hls.Events.ERROR, (_event, error) => {
            if (stopped || hls !== player) return;
            if (error.details === Hls.ErrorDetails.KEY_SYSTEM_NO_ACCESS) return fail(DRM_UNSUPPORTED);
            const kind = kindOf(error.type);
            if (kind === 'media' && video.error) return; // the video's own error event below reports it
            handle({ fatal: error.fatal, kind, status: error.response?.code || undefined });
        });
        // hls.js reports a segment the browser cannot read as a minor error, though the video element is dead by then.
        video.addEventListener('error', () => handle({ fatal: true, kind: 'media' }), { signal: listeners.signal });
        player.loadSource(data.url);
        player.attachMedia(video);
    }

    /** iPhone: Safari plays the AES-128 playlist itself. */
    function startNative(data: ExclusivePlayback, ready: () => void) {
        video.src = data.url;
        video.addEventListener('loadedmetadata', () => {
            if (at > 0) video.currentTime = at;
            ready();
        }, { once: true, signal: listeners.signal });
        video.addEventListener('error', () => {
            // Safari does not say why; an expired link is the likely reason.
            if (recovery.next({ fatal: true, kind: 'network', status: 403 }) === 'refresh') refresh();
            else fail('Không phát được video này');
        }, { signal: listeners.signal });
    }

    void load();
    return () => {
        stopped = true;
        release();
        onWatermark(null);
        onAudio(NO_AUDIO);
        onPreview([]);
        onQuality(NO_QUALITY);
    };
}
