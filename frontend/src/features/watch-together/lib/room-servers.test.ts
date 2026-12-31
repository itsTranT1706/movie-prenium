import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildRoomServers, findRoomServer, HOSTED_FROM, roomIndexOf } from './room-servers.ts';

const episode = (n: number) => ({ episodeNumber: n, streamUrl: `https://x/${n}.m3u8` });
const third = [{ serverName: 'Vietsub', episodes: [episode(1)] }, { serverName: 'Lồng tiếng', episodes: [episode(1)] }];
const hosted = {
    status: 'ok' as const,
    episodes: [{ id: 'e', name: 'Tập 2', number: 2, sources: [{ id: 's1', serverName: 'HD', protection: 'drm' as const }] }],
};

test('third-party servers keep their old numbers and ours start at a fixed one', () => {
    const servers = buildRoomServers(third, hosted, 1);
    assert.deepEqual(servers.map((s) => [s.index, s.hosted]), [[0, false], [1, false], [HOSTED_FROM, true]]);
    assert.equal(findRoomServer(servers, HOSTED_FROM)?.episodes[0].exclusiveSourceId, 's1');
});

test('the number of our server does not depend on how many others there are', () => {
    assert.equal(buildRoomServers([], hosted, 1)[0].index, HOSTED_FROM);
    assert.equal(roomIndexOf(1, true), HOSTED_FROM);
    assert.equal(roomIndexOf(2, false), 1);
});

test('a server without episodes does not shift the ones after it', () => {
    const servers = buildRoomServers([{ serverName: 'A', episodes: [] }, ...third], null, 1);
    assert.deepEqual(servers.map((s) => s.index), [1, 2]);
});

test('a room on a server of ours never falls back to another one', () => {
    assert.equal(findRoomServer(buildRoomServers(third, null, 1), HOSTED_FROM), undefined);
    assert.equal(findRoomServer(buildRoomServers(third, { status: 'unavailable' }, 1), HOSTED_FROM), undefined);
});

test('a room made without choosing a server plays the first one, ours when there is no other', () => {
    assert.equal(findRoomServer(buildRoomServers(third, hosted, 1), 0)?.serverName, 'Vietsub');
    assert.equal(findRoomServer(buildRoomServers(undefined, hosted, 1), 0)?.hosted, true);
    assert.equal(findRoomServer([], 0), undefined);
});
