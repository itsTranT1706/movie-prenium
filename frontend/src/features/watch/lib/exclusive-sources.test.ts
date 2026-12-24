import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildWatchServers } from './exclusive-sources.ts';

const third = [{ serverName: '#Hà Nội (Vietsub)', episodes: [{ episodeNumber: 1, title: 'Tập 1', streamUrl: 'https://x/1.m3u8' }] }];
const src = (id: string, serverName = 'PhePhim') => ({ id, serverName, protection: 'drm' as const });

test('our own server comes first and the others keep the ids saved in watch history', () => {
    const r = buildWatchServers(third, { status: 'ok', episodes: [{ id: 'e', name: 'Full', number: 1, sources: [src('s1')] }] });
    assert.deepEqual(r.seasons.map((s) => [s.id, s.name]), [['phephim1', 'PhePhim'], ['server1', '#Hà Nội (Vietsub)']]);
    assert.equal(r.sources[0].episodes[0].exclusiveSourceId, 's1');
    assert.equal(r.sources[0].episodes[0].streamUrl, undefined);
    assert.equal(r.sources[1], third[0]);
    assert.equal(r.exclusiveCount, 1);
});

test('each source of an episode becomes a server; an episode without that source is left out of it', () => {
    const r = buildWatchServers([], { status: 'ok', episodes: [
        { id: 'a', name: 'Tập 1', number: 1, sources: [src('a1', 'Vietsub'), src('a2', 'Lồng tiếng')] },
        { id: 'b', name: 'Tập 2', number: 2, sources: [src('b1', 'Vietsub')] },
    ] });
    assert.deepEqual(r.seasons.map((s) => s.name), ['PhePhim (Vietsub)', 'PhePhim (Lồng tiếng)']);
    assert.deepEqual(r.sources.map((s) => s.episodes.map((e) => e.exclusiveSourceId)), [['a1', 'b1'], ['a2']]);
});

test('two sources with one name are two servers', () => {
    const r = buildWatchServers([], { status: 'ok', episodes: [{ id: 'a', name: 'Full', number: null, sources: [src('x'), src('y')] }] });
    assert.deepEqual(r.sources.map((s) => s.episodes[0].exclusiveSourceId), ['x', 'y']);
    assert.equal(r.sources[0].episodes[0].episodeNumber, 1);
});

test('when the CMS is down the other servers play; with none, our server is shown so the player can explain', () => {
    assert.deepEqual(buildWatchServers(third, { status: 'unavailable' }).seasons.map((s) => s.id), ['server1']);
    const only = buildWatchServers([], { status: 'unavailable' });
    assert.deepEqual(only.seasons.map((s) => s.id), ['phephim1']);
    assert.ok(only.sources[0].episodes[0].exclusiveSourceId);
});

test('an ordinary movie is unchanged, and a server without episodes does not shift the ones after it', () => {
    const list = [{ serverName: 'A', episodes: [] }, ...third];
    const r = buildWatchServers(list, null);
    assert.deepEqual(r.seasons.map((s) => s.id), ['server2']);
    assert.equal(r.sources[0], third[0]);
    assert.deepEqual(buildWatchServers(undefined, null).seasons, []);
});
