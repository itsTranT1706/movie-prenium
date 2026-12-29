import type { HlsConfig, Loader, PlaylistLoaderConstructor, PlaylistLoaderContext } from 'hls.js';

/** Gives the key of a sound playlist its own address; the server ignores the query. */
export const markAudioKey = (playlist: string) =>
    playlist.replace(/^(#EXT-X-KEY:.*URI=")([^"?]+)"/gm, '$1$2?for=audio"');

/**
 * Picture and sound share one AES-128 key. hls.js 1.6 asks for it twice at the start, fails the first request ("decryptdata
 * unset or changed") and then drops the quality by a level, also one the viewer picked. Two addresses keep them apart.
 */
export function separateAudioKey(Base: HlsConfig['loader']): PlaylistLoaderConstructor {
    return class extends (Base as unknown as new (config: HlsConfig) => Loader<PlaylistLoaderContext>) {
        load(...[context, config, callbacks]: Parameters<Loader<PlaylistLoaderContext>['load']>) {
            if ((context.type as string) !== 'audioTrack') return super.load(context, config, callbacks);
            super.load(context, config, {
                ...callbacks,
                onSuccess: (response, ...rest) => {
                    if (typeof response.data === 'string') response.data = markAudioKey(response.data);
                    callbacks.onSuccess(response, ...rest);
                },
            });
        }
    } as unknown as PlaylistLoaderConstructor;
}
