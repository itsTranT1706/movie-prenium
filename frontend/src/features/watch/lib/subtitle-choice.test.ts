import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readSecondChoice, readSubtitleChoice, saveSecondChoice, saveSubtitleChoice, secondToShow, subtitleToShow } from './subtitle-choice.ts';

const episode1 = [{ id: 'a1', language: 'vi', label: 'Tiếng Việt' }, { id: 'a2', language: 'en', label: 'English' }];
const episode2 = [{ id: 'b1', language: 'en', label: 'English' }, { id: 'b2', language: 'vi', label: 'Tiếng Việt' }];

test('the language picked on one episode carries over to the next', () => {
    assert.equal(subtitleToShow(episode1, 'vi'), 'a1');
    assert.equal(subtitleToShow(episode2, 'vi'), 'b2');
});

test('an episode without that language, or without any subtitle, shows none', () => {
    assert.equal(subtitleToShow([episode2[0]], 'vi'), 'off');
    assert.equal(subtitleToShow([], 'vi'), 'off');
});

test('the default shows until the viewer picks something, and stays off when turned off', () => {
    const options = [episode1[0], { ...episode1[1], isDefault: true }];
    assert.equal(subtitleToShow(episode1, null), 'off');
    assert.equal(subtitleToShow(options, null), 'a2');
    assert.equal(subtitleToShow(options, 'off'), 'off');
});

test('a choice is remembered, in its language', () => {
    const items: Record<string, string> = {};
    const storage = { getItem: (k: string) => items[k] ?? null, setItem: (k: string, v: string) => { items[k] = v; } };
    assert.equal(readSubtitleChoice(storage), null);
    saveSubtitleChoice(storage, 'off');
    assert.equal(readSubtitleChoice(storage), 'off');
});

test('a second language shows under the first, on every episode', () => {
    assert.equal(secondToShow(episode1, 'en', 'a1'), 'a2');
    assert.equal(secondToShow(episode2, 'en', 'b2'), 'b1');
    assert.equal(secondToShow(episode1, 'en', 'local'), 'a2');
});

test('no second one when it is the first, when subtitles are off, or when nothing was picked', () => {
    assert.equal(secondToShow(episode1, 'vi', 'a1'), 'off');
    assert.equal(secondToShow(episode1, 'en', 'off'), 'off');
    assert.equal(secondToShow(episode1, 'off', 'a1'), 'off');
    assert.equal(secondToShow(episode1, null, 'a1'), 'off');
    assert.equal(secondToShow([episode1[0]], 'en', 'a1'), 'off');
});

test('the two choices are remembered apart', () => {
    const items: Record<string, string> = {};
    const storage = { getItem: (k: string) => items[k] ?? null, setItem: (k: string, v: string) => { items[k] = v; } };
    saveSubtitleChoice(storage, 'vi');
    saveSecondChoice(storage, 'en');
    assert.equal(readSubtitleChoice(storage), 'vi');
    assert.equal(readSecondChoice(storage), 'en');
});
