import { buildWatchServers, type ExclusiveEpisodes, type WatchSource } from '../../watch/lib/exclusive-sources.ts';

/**
 * Where our own servers start in a room's `serverIndex`. Third-party servers keep the numbers below it. The gap keeps
 * the two apart when the app and the web do not see the same number of third-party servers. The app uses the same
 * number, and the backend accepts up to 50.
 */
export const HOSTED_FROM = 25;

export interface RoomServer extends WatchSource {
    index: number;
    hosted: boolean;
}

/** The room number of a server of the watch page. [number] is the one in its season, counted from 1. */
export const roomIndexOf = (number: number, hosted: boolean) => (hosted ? HOSTED_FROM : 0) + number - 1;

/** The servers a room can play, third-party ones first. */
export function buildRoomServers(thirdParty: WatchSource[] | undefined, exclusive: ExclusiveEpisodes | null, episode: number): RoomServer[] {
    const { sources, seasons, exclusiveCount } = buildWatchServers(thirdParty, exclusive, episode);
    const all = sources.map((source, i) => {
        const hosted = i < exclusiveCount;
        return { ...source, hosted, index: roomIndexOf(seasons[i].number, hosted) };
    });
    return [...all.slice(exclusiveCount), ...all.slice(0, exclusiveCount)];
}

/**
 * The server a room is on. Undefined when it is one of ours that this account cannot see: playing another one instead
 * would show a different cut at the same second.
 */
export function findRoomServer(servers: RoomServer[], index: number): RoomServer | undefined {
    return servers.find((server) => server.index === index) ?? (index < HOSTED_FROM ? servers[0] : undefined);
}
