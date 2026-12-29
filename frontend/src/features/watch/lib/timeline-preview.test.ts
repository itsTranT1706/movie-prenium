import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parsePreview, previewAt } from './timeline-preview.ts';

const VTT = `WEBVTT

00:00:00.000 --> 00:00:10.000
s1.jpg#xywh=0,0,240,136

01:02:40.000 --> 01:02:50.000
s4.jpg#xywh=1440,952,240,136
`;

test('tiles keep the signed address of the video and match a moment', () => {
    const tiles = parsePreview(VTT, 'https://v.example/v/1.sig/videos/a/b-12345678/preview/index.vtt');
    assert.deepEqual(tiles[1], { start: 3760, end: 3770, url: 'https://v.example/v/1.sig/videos/a/b-12345678/preview/s4.jpg', x: 1440, y: 952, width: 240, height: 136 });
    assert.equal(previewAt(tiles, 0), tiles[0]);
    assert.equal(previewAt(tiles, 3765), tiles[1]);
    assert.equal(previewAt(tiles, 9999), tiles[1]);
    assert.equal(previewAt([], 5), null);
    assert.deepEqual(parsePreview('<html>', 'https://v.example/x'), []);
});
