export interface ExclusiveEpisode {
    id: string;
    name: string;
    number: number | null;
    /** Our own copy of the picture set in the CMS. */
    thumbnail?: string | null;
    sources: { id: string; serverName: string; protection: 'aes128' | 'drm' }[];
}

/** Answer of `/movies/:slug/exclusive`. */
export type ExclusiveEpisodes = { status: 'ok'; episodes: ExclusiveEpisode[] } | { status: 'unavailable' };

export interface WatchEpisode {
    episodeNumber: number;
    title?: string;
    /** Set only when the CMS gives the episode a name of its own. */
    name?: string;
    thumbnail?: string;
    streamUrl?: string;
    embedUrl?: string;
    /** Set for a video we host: its address is asked for just before playing. */
    exclusiveSourceId?: string;
}

export interface WatchSource {
    serverName?: string;
    episodes: WatchEpisode[];
}

export interface WatchSeason {
    id: string;
    number: number;
    name: string;
    episodes: { id: string; number: number; title: string; name?: string; thumbnail?: string }[];
}

/** Stands for a video we could not look up: the backend answers why (CMS down or video gone) and the player shows it. */
export const UNAVAILABLE_SOURCE = 'unavailable';

/** CMS episodes may lack a number; those get numbers no other episode has. */
function numbersOf(episodes: ExclusiveEpisode[]): number[] {
    let last = Math.max(0, ...episodes.map((e) => e.number ?? 0));
    return episodes.map((e) => e.number ?? ++last);
}

/** "Tập 01", "3" and "Full" say nothing the number does not. */
const ownName = (name: string) => (/^\s*((tập|tap|episode|ep)?[\s.]*\d+|full)?\s*$/i.test(name) ? undefined : name.trim());

function ownServers(episodes: ExclusiveEpisode[]): WatchSource[] {
    const numbers = numbersOf(episodes);
    const servers = new Map<string, WatchSource & { label: string }>();
    episodes.forEach((episode, index) => {
        const seen = new Map<string, number>();
        for (const source of episode.sources) {
            const nth = (seen.get(source.serverName) ?? 0) + 1;
            seen.set(source.serverName, nth);
            const key = `${source.serverName}#${nth}`;
            const label = nth > 1 ? `${source.serverName} ${nth}` : source.serverName;
            if (!servers.has(key)) servers.set(key, { label, episodes: [] });
            servers.get(key)!.episodes.push({ episodeNumber: numbers[index], title: episode.name, name: ownName(episode.name), thumbnail: episode.thumbnail ?? undefined, exclusiveSourceId: source.id });
        }
    });
    const list = [...servers.values()];
    return list.map(({ label, episodes: own }) => ({ serverName: list.length > 1 ? `PhePhim (${label})` : 'PhePhim', episodes: own }));
}

/**
 * Servers of the watch page, ours first. `seasons[i]` always describes `sources[i]`. Third-party servers keep the
 * `serverN` ids they had before, because watch history stores them.
 */
export function buildWatchServers(thirdParty: WatchSource[] | undefined, exclusive: ExclusiveEpisodes | null, requestedEpisode = 1) {
    const others = (thirdParty ?? []).map((source, index) => ({ source, id: `server${index + 1}`, number: index + 1 })).filter((s) => s.source.episodes?.length);

    let own: WatchSource[] = [];
    if (exclusive?.status === 'ok') own = ownServers(exclusive.episodes);
    else if (exclusive && !others.length) own = [{ serverName: 'PhePhim', episodes: [{ episodeNumber: requestedEpisode, exclusiveSourceId: UNAVAILABLE_SOURCE }] }];

    const all = [...own.map((source, index) => ({ source, id: `phephim${index + 1}`, number: index + 1 })), ...others];
    const seasons: WatchSeason[] = all.map(({ source, id, number }) => ({
        id,
        number,
        name: source.serverName || `Server ${number}`,
        episodes: source.episodes.map((ep) => ({ id: `e${ep.episodeNumber}`, number: ep.episodeNumber, title: ep.title || `Tập ${ep.episodeNumber}`, name: ep.name, thumbnail: ep.thumbnail })),
    }));
    return { sources: all.map((s) => s.source), seasons, exclusiveCount: own.length };
}
