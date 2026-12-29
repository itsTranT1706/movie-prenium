export interface SubtitleOption {
    id: string;
    language?: string;
    label?: string;
    isDefault?: boolean;
}

/** The language the viewer picked, or 'off'. Each episode has its own file for it. */
export type SubtitleChoice = string;

const KEY = 'phephim_subtitle_language';

/** Null until the viewer picks something: then the default of the episode shows. */
export const readSubtitleChoice = (storage: Pick<Storage, 'getItem'>): SubtitleChoice | null => storage.getItem(KEY);

export const saveSubtitleChoice = (storage: Pick<Storage, 'setItem'>, choice: SubtitleChoice) =>
    storage.setItem(KEY, choice);

/** The id of the subtitle to show among those of this episode (one for each language), or 'off'. */
export function subtitleToShow(options: SubtitleOption[], choice: SubtitleChoice | null): string {
    if (choice === 'off') return 'off';
    return options.find((s) => (choice ? s.language === choice : s.isDefault))?.id ?? 'off';
}
