import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readEpisodePictures } from './episode-view.ts';

test('pictures are shown until they are turned off, also when storage is blocked', () => {
    assert.equal(readEpisodePictures({ getItem: () => null }), true);
    assert.equal(readEpisodePictures({ getItem: () => 'on' }), true);
    assert.equal(readEpisodePictures({ getItem: () => 'off' }), false);
    assert.equal(readEpisodePictures({ getItem: () => { throw new Error('blocked'); } }), true);
});
