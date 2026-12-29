export interface SubtitleStyle {
    subColor: string;
    /** Of the second language. */
    secondSubColor: string;
    subBgOpacity: number;
    /** Pixels on a picture 720 high; grows and shrinks with the picture. */
    subSize: number;
    subPosition: number;
    subEdge: string;
}

export const DEFAULT_SUBTITLE_STYLE: SubtitleStyle = {
    subColor: 'white',
    secondSubColor: '#ffe9a8',
    subBgOpacity: 0,
    subSize: 38,
    subPosition: 5,
    subEdge: 'stroke',
};

/** The same colours as the app. */
export const SUBTITLE_COLORS = ['white', '#ffe9a8', '#ffd60a', '#7cfc9a', '#8fd3ff', '#ff9ec7'];

const KEY = 'phephim_subtitle_styles_v3';
/**
 * Earlier saves, newest first, with their defaults: the player saves those for everyone, so they say nothing about what
 * the viewer wanted.
 */
const OLD: [key: string, defaults: Partial<SubtitleStyle>][] = [
    ['phephim_subtitle_styles_v2', { subEdge: 'shadow' }],
    ['phephim_subtitle_styles', { subSize: 24, subBgOpacity: 65, subEdge: 'shadow' }],
];

export function readSubtitleStyle(storage: Pick<Storage, 'getItem'>): SubtitleStyle {
    try {
        const current = storage.getItem(KEY);
        if (current) return { ...DEFAULT_SUBTITLE_STYLE, ...JSON.parse(current) };
        for (const [key, defaults] of OLD) {
            const saved = storage.getItem(key);
            if (!saved) continue;
            const chosen = Object.entries(JSON.parse(saved)).filter(([name, value]) => defaults[name as keyof SubtitleStyle] !== value);
            return { ...DEFAULT_SUBTITLE_STYLE, ...Object.fromEntries(chosen) };
        }
    } catch {
        // Broken settings: the defaults.
    }
    return DEFAULT_SUBTITLE_STYLE;
}

export const saveSubtitleStyle = (storage: Pick<Storage, 'setItem'>, style: SubtitleStyle) =>
    storage.setItem(KEY, JSON.stringify(style));

/** Follows the height of the picture, so full screen is as easy to read as a small window; never tiny on a phone. */
export const subtitleFontSize = (size: number) => `max(${(size * 0.53).toFixed(1)}px, ${(size / 7.2).toFixed(2)}cqh)`;

/** 'stroke' is the thin black outline of the app: four hard shadows, which leave the letters whole. */
export const subtitleShadow = (edge: string) => {
    if (edge === 'stroke') return [[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([x, y]) => `${x * 0.045}em ${y * 0.045}em 0 black`).join(', ');
    return edge === 'shadow' ? '0 0 4px rgba(0,0,0,0.9), 0 2px 4px rgba(0,0,0,0.8)' : 'none';
};
