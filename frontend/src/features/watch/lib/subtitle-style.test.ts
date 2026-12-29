import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DEFAULT_SUBTITLE_STYLE, readSubtitleStyle, saveSubtitleStyle, subtitleFontSize } from './subtitle-style.ts';

const storage = (items: Record<string, string> = {}) => ({
    getItem: (key: string) => items[key] ?? null,
    setItem: (key: string, value: string) => { items[key] = value; },
});

test('a new viewer gets the defaults, and so does one with broken settings', () => {
    assert.deepEqual(readSubtitleStyle(storage()), DEFAULT_SUBTITLE_STYLE);
    assert.deepEqual(readSubtitleStyle(storage({ phephim_subtitle_styles_v3: '{' })), DEFAULT_SUBTITLE_STYLE);
});

test('old settings: untouched defaults move to the new look, real choices stay', () => {
    const old = { subColor: 'yellow', subBgOpacity: 65, subSize: 24, subPosition: 12, subEdge: 'shadow' };
    assert.deepEqual(readSubtitleStyle(storage({ phephim_subtitle_styles: JSON.stringify(old) })), {
        ...DEFAULT_SUBTITLE_STYLE, subColor: 'yellow', subPosition: 12,
    });
    const chosen = readSubtitleStyle(storage({ phephim_subtitle_styles: JSON.stringify({ ...old, subSize: 30, subBgOpacity: 95 }) }));
    assert.deepEqual([chosen.subSize, chosen.subBgOpacity], [30, 95]);
});

test('what the viewer picks now is kept, even when it equals an old default', () => {
    const box = storage();
    saveSubtitleStyle(box, { ...DEFAULT_SUBTITLE_STYLE, subSize: 24, subBgOpacity: 65 });
    const read = readSubtitleStyle(box);
    assert.deepEqual([read.subSize, read.subBgOpacity], [24, 65]);
});

test('the size follows the picture', () => {
    assert.equal(subtitleFontSize(36), 'max(19.1px, 5.00cqh)');
});

test('the soft shadow that was saved for everyone gives way to the outline; other choices stay', () => {
    const v2 = { subColor: '#00e5ff', subBgOpacity: 0, subSize: 50, subPosition: 5, subEdge: 'shadow' };
    assert.deepEqual(readSubtitleStyle(storage({ phephim_subtitle_styles_v2: JSON.stringify(v2) })), {
        ...DEFAULT_SUBTITLE_STYLE, subColor: '#00e5ff', subSize: 50, subEdge: 'stroke',
    });
    const none = readSubtitleStyle(storage({ phephim_subtitle_styles_v2: JSON.stringify({ ...v2, subEdge: 'none' }) }));
    assert.equal(none.subEdge, 'none');
});

test('each line keeps its own colour', () => {
    const box = storage();
    assert.notEqual(DEFAULT_SUBTITLE_STYLE.subColor, DEFAULT_SUBTITLE_STYLE.secondSubColor);
    saveSubtitleStyle(box, { ...DEFAULT_SUBTITLE_STYLE, secondSubColor: '#7cfc9a' });
    assert.deepEqual([readSubtitleStyle(box).subColor, readSubtitleStyle(box).secondSubColor], ['white', '#7cfc9a']);
});
