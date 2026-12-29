import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildWatchServers, UNAVAILABLE_SOURCE } from './exclusive-sources.ts';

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

test('an unavailable movie keeps the episode the viewer asked for', () => {
    const r = buildWatchServers([], { status: 'unavailable' }, 5);
    assert.equal(r.seasons[0].episodes[0].id, 'e5');
    assert.equal(r.sources[0].episodes[0].exclusiveSourceId, UNAVAILABLE_SOURCE);
});

test('an episode without a number never takes the number of another one', () => {
    const ep = (id: string, number: number | null) => ({ id, name: id, number, sources: [src(id)] });
    const r = buildWatchServers([], { status: 'ok', episodes: [ep('a', 2), ep('b', null), ep('c', 3), ep('d', null)] });
    assert.deepEqual(r.sources[0].episodes.map((e) => e.episodeNumber), [2, 4, 3, 5]);
});

test('an episode keeps its own name and picture; a name that only repeats the number is none', () => {
    const ep = (number: number, name: string, thumbnail: string | null = null) => ({ id: `${number}`, name, number, thumbnail, sources: [src(`${number}`)] });
    const r = buildWatchServers(third, { status: 'ok', episodes: [ep(1, 'Full'), ep(2, 'Chiếc nón phân loại', 'https://img/2.webp'), ep(3, 'Tập 03'), ep(4, '4')] });
    assert.deepEqual(r.seasons[0].episodes.map((e) => e.name), [undefined, 'Chiếc nón phân loại', undefined, undefined]);
    assert.deepEqual(r.seasons[0].episodes.map((e) => e.thumbnail), [undefined, 'https://img/2.webp', undefined, undefined]);
    assert.equal(r.seasons[1].episodes[0].name, undefined);
});
