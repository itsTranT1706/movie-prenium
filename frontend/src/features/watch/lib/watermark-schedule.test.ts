import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CORNERS, cornerPicker, hiddenMs, MAX_HIDDEN_MS, MIN_HIDDEN_MS, pictureInset } from './watermark-schedule.ts';

test('every round visits all four corners', () => {
    const next = cornerPicker();
    for (let round = 0; round < 20; round++) {
        assert.deepEqual(new Set([next(), next(), next(), next()]), new Set(CORNERS));
    }
});

test('the pause stays between 30 and 60 seconds', () => {
    assert.equal(hiddenMs(() => 0), MIN_HIDDEN_MS);
    assert.equal(hiddenMs(() => 1), MAX_HIDDEN_MS);
});

test('the code stays on the picture, not on the black bars', () => {
    assert.deepEqual(pictureInset(2000, 900, 1600, 900), { x: 200, y: 0 });
    assert.deepEqual(pictureInset(1600, 900, 1600, 800), { x: 0, y: 50 });
    assert.deepEqual(pictureInset(1600, 900, 1920, 1080), { x: 0, y: 0 });
    assert.deepEqual(pictureInset(1600, 900, 0, 0), { x: 0, y: 0 });
});
