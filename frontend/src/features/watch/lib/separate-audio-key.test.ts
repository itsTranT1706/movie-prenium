import assert from 'node:assert/strict';
import { test } from 'node:test';
import { markAudioKey } from './separate-audio-key.ts';

test('only the key address changes', () => {
    const playlist = '#EXTM3U\n#EXT-X-KEY:METHOD=AES-128,URI="key",IV=0x01\n#EXT-X-MAP:URI="audio-vi/init.mp4"\naudio-vi/seg_1.m4s\n';
    assert.equal(markAudioKey(playlist), playlist.replace('"key"', '"key?for=audio"'));
    assert.equal(markAudioKey('#EXTM3U\naudio-vi/seg_1.m4s\n'), '#EXTM3U\naudio-vi/seg_1.m4s\n');
});
