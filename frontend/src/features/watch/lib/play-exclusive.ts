import Hls from 'hls.js';
import { exclusiveService, type ExclusivePlayback } from '../api/exclusive.service';
import { DRM_UNSUPPORTED, ExclusiveRecovery, playbackErrorMessage, type PlaybackFailure } from './exclusive-recovery';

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
    /** The account code to show over the picture; null for a video without DRM. */
    onWatermark(code: string | null): void;
}

const WIDEVINE = 'com.widevine.alpha';
/** Playback this long without an error counts as recovered. */
const HEALTHY_AFTER_MS = 30_000;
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
export function playExclusive({ video, source, startAt, autoplay, onHls, onReady, onError, onWatermark }: Options): () => void {
    const recovery = new ExclusiveRecovery();
    let stopped = false;
    let hls: Hls | null = null;
    let healthyTimer: ReturnType<typeof setTimeout> | undefined;
    let onVideoError: (() => void) | undefined;

    const release = () => {
        clearTimeout(healthyTimer);
        if (onVideoError) video.removeEventListener('error', onVideoError);
        onVideoError = undefined;
        hls?.destroy();
        hls = null;
        onHls(null);
    };

    const fail = (message: string) => {
        release();
        if (!stopped) onError(message);
    };

    const refresh = () => {
        const at = video.currentTime || startAt;
        const playing = !video.paused;
        release();
        void load(at, playing);
    };

    async function load(at: number, play: boolean) {
        const response = await exclusiveService.getPlayback(source.slug, source.sourceId);
        if (stopped) return;
        if (!response.success || !response.data) return fail(playbackErrorMessage(response.status));
        const data = response.data;
        if (data.drm && !(Hls.isSupported() && (await supportsWidevine()))) return fail(DRM_UNSUPPORTED);
        if (stopped) return;

        onWatermark(data.watermark);
        const ready = () => {
            onReady();
            if (play) video.play().catch(() => { /* the browser wants a click first */ });
        };

        if (Hls.isSupported()) startHls(data, at, ready);
        else startNative(data, at, ready);
        healthyTimer = setTimeout(() => recovery.healthy(), HEALTHY_AFTER_MS);
    }

    function startHls(data: ExclusivePlayback, at: number, ready: () => void) {
        let drm = data.drm;
        const player = new Hls({
            enableWorker: true,
            startLevel: -1,
            startPosition: at > 0 ? at : -1,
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
        const handle = (failure: PlaybackFailure) => {
            switch (recovery.next(failure)) {
                case 'restart': return player.startLoad();
                case 'recover': return player.recoverMediaError();
                case 'refresh': return refresh();
                case 'fail': return fail('Không phát được video này');
            }
        };
        player.on(Hls.Events.MANIFEST_PARSED, ready);
        player.on(Hls.Events.ERROR, (_event, error) => {
            if (stopped || hls !== player) return;
            if (error.details === Hls.ErrorDetails.KEY_SYSTEM_NO_ACCESS) return fail(DRM_UNSUPPORTED);
            const kind = kindOf(error.type);
            if (kind === 'media' && video.error) return; // the video's own error event below reports it
            handle({ fatal: error.fatal, kind, status: error.response?.code || undefined });
        });
        // hls.js reports a segment the browser cannot read as a minor error, though the video element is dead by then.
        onVideoError = () => handle({ fatal: true, kind: 'media' });
        video.addEventListener('error', onVideoError);
        player.loadSource(data.url);
        player.attachMedia(video);
    }

    /** iPhone: Safari plays the AES-128 playlist itself. */
    function startNative(data: ExclusivePlayback, at: number, ready: () => void) {
        video.src = data.url;
        video.addEventListener('loadedmetadata', () => {
            if (at > 0) video.currentTime = at;
            ready();
        }, { once: true });
        onVideoError = () => {
            // Safari does not say why; an expired link is the likely reason.
            if (recovery.next({ fatal: true, kind: 'network', status: 403 }) === 'refresh') refresh();
            else fail('Không phát được video này');
        };
        video.addEventListener('error', onVideoError);
    }

    void load(startAt, autoplay);
    return () => {
        stopped = true;
        release();
        onWatermark(null);
    };
}
