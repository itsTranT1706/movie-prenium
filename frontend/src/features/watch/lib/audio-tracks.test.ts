import assert from 'node:assert/strict';
import { test } from 'node:test';
import { pickAudio, type AudioTrack } from './audio-tracks.ts';

const tracks: AudioTrack[] = [
    { name: 'Tiếng Việt (Lồng tiếng)', lang: 'vi', isDefault: false },
    { name: 'Tiếng Việt (Thuyết minh)', lang: 'vi', isDefault: true },
    { name: 'Tiếng Anh', lang: 'en', isDefault: false },
];

test('nothing chosen before leaves the choice to the video', () => {
    assert.equal(pickAudio(tracks, null), -1);
});

test('the same track wins', () => {
    assert.equal(pickAudio(tracks, { name: 'Tiếng Việt (Lồng tiếng)', lang: 'vi' }), 0);
    assert.equal(pickAudio(tracks, { name: 'Tiếng Anh', lang: 'en' }), 2);
});

test('another name falls back to the language, its default track first', () => {
    assert.equal(pickAudio(tracks, { name: 'Tiếng Việt', lang: 'vi' }), 1);
    assert.equal(pickAudio(tracks, { name: 'English 5.1', lang: 'en' }), 2);
});

test('a language the video does not have leaves the choice to the video', () => {
    assert.equal(pickAudio(tracks, { name: 'Tiếng Nhật', lang: 'ja' }), -1);
    assert.equal(pickAudio(tracks, { name: 'Tiếng 1' }), -1);
    assert.equal(pickAudio([], { name: 'Tiếng Anh', lang: 'en' }), -1);
});
