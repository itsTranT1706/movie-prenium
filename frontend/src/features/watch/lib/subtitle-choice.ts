export interface SubtitleOption {
    id: string;
    language?: string;
    label?: string;
    isDefault?: boolean;
}

/** The language the viewer picked, or 'off'. Each episode has its own file for it. */
export type SubtitleChoice = string;

const KEY = 'phephim_subtitle_language';
const SECOND_KEY = 'phephim_second_subtitle_language';

/** Null until the viewer picks something: then the default of the episode shows. */
export const readSubtitleChoice = (storage: Pick<Storage, 'getItem'>): SubtitleChoice | null => storage.getItem(KEY);

export const saveSubtitleChoice = (storage: Pick<Storage, 'setItem'>, choice: SubtitleChoice) =>
    storage.setItem(KEY, choice);

/** The second language, shown under the first; null or 'off' for none. */
export const readSecondChoice = (storage: Pick<Storage, 'getItem'>): SubtitleChoice | null => storage.getItem(SECOND_KEY);

export const saveSecondChoice = (storage: Pick<Storage, 'setItem'>, choice: SubtitleChoice) =>
    storage.setItem(SECOND_KEY, choice);

/** The id of the subtitle to show among those of this episode (one for each language), or 'off'. */
export function subtitleToShow(options: SubtitleOption[], choice: SubtitleChoice | null): string {
    if (choice === 'off') return 'off';
    return options.find((s) => (choice ? s.language === choice : s.isDefault))?.id ?? 'off';
}

/** The id of the second subtitle, or 'off'. It never shows alone, nor the same one twice; [first] is the id of the first. */
export function secondToShow(options: SubtitleOption[], choice: SubtitleChoice | null, first: string): string {
    if (first === 'off' || !choice) return 'off';
    const id = options.find((s) => s.language === choice)?.id;
    return id && id !== first ? id : 'off';
}
