import assert from 'node:assert/strict';
import { test } from 'node:test';
import { levelFor, levelsAbove, qualityName } from './video-quality.ts';

const level = (width: number, height: number) => ({ width, height });
const film = [level(853, 388), level(1275, 580), level(1917, 872)];

test('a wide film is named by its width', () => {
    assert.deepEqual(film.map(qualityName), ['480p', '720p', '1080p']);
    assert.deepEqual([level(1920, 1080), level(1440, 1080), level(3840, 1600), level(640, 360), level(426, 240)].map(qualityName),
        ['1080p', '1080p', '2160p', '360p', '240p']);
});

test('a choice finds its level, or the best one below it', () => {
    assert.equal(levelFor(film, '1080p'), 2);
    assert.equal(levelFor(film, '480p'), 0);
    assert.equal(levelFor(film, '2160p'), 2);
    assert.equal(levelFor(film.slice(1), '480p'), 0);
    assert.equal(levelFor(film, 'auto'), -1);
    assert.equal(levelFor([], '1080p'), -1);
});

test('levels without a key are removed from the end; the lowest one always stays', () => {
    assert.deepEqual(levelsAbove(film, 720), [2]);
    assert.deepEqual(levelsAbove(film, 480), [2, 1]);
    assert.deepEqual(levelsAbove(film, 1080), []);
    assert.deepEqual(levelsAbove(film.slice(1), 480), [1]);
    assert.deepEqual(levelsAbove([...film].reverse(), 480), [1, 0]);
});
