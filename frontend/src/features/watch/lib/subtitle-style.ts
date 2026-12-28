export interface SubtitleStyle {
    subColor: string;
    subBgOpacity: number;
    /** Pixels on a picture 720 high; grows and shrinks with the picture. */
    subSize: number;
    subPosition: number;
    subEdge: string;
}

export const DEFAULT_SUBTITLE_STYLE: SubtitleStyle = {
    subColor: 'white',
    subBgOpacity: 0,
    subSize: 38,
    subPosition: 5,
    subEdge: 'shadow',
};

const KEY = 'phephim_subtitle_styles_v2';
const OLD_KEY = 'phephim_subtitle_styles';
/** The player used to save its defaults for everyone, so these say nothing about what the viewer wanted. */
const OLD_DEFAULTS: Partial<SubtitleStyle> = { subSize: 24, subBgOpacity: 65 };

export function readSubtitleStyle(storage: Pick<Storage, 'getItem'>): SubtitleStyle {
    try {
        const current = storage.getItem(KEY);
        if (current) return { ...DEFAULT_SUBTITLE_STYLE, ...JSON.parse(current) };
        const old = Object.entries(JSON.parse(storage.getItem(OLD_KEY) ?? '{}'))
            .filter(([name, value]) => OLD_DEFAULTS[name as keyof SubtitleStyle] !== value);
        return { ...DEFAULT_SUBTITLE_STYLE, ...Object.fromEntries(old) };
    } catch {
        return DEFAULT_SUBTITLE_STYLE;
    }
}

export const saveSubtitleStyle = (storage: Pick<Storage, 'setItem'>, style: SubtitleStyle) =>
    storage.setItem(KEY, JSON.stringify(style));

/** Follows the height of the picture, so full screen is as easy to read as a small window; never tiny on a phone. */
export const subtitleFontSize = (size: number) => `max(${(size * 0.53).toFixed(1)}px, ${(size / 7.2).toFixed(2)}cqh)`;
