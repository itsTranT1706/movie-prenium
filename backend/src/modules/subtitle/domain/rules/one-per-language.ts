import type { Subtitle } from '../entities/subtitle.entity';

const NAMES = new Intl.DisplayNames(['vi'], { type: 'language' });

/** "VI", "vie" and "vi" are one language. An admin typed the code, so it may also be none at all. */
export function languageCode(typed: string): string {
  try {
    return Intl.getCanonicalLocales(typed.trim().replace(/_/g, '-'))[0] ?? typed;
  } catch {
    return typed.trim().toLowerCase();
  }
}

const isBetter = (a: Subtitle, b: Subtitle) => (a.isDefault === b.isDefault ? a.createdAt > b.createdAt : a.isDefault);

/**
 * What a viewer chooses from: languages, not files. Of several files in one language the default one counts, or else
 * the newest. Vietnamese comes first, then the others by name.
 */
export function onePerLanguage(subtitles: Subtitle[]): Subtitle[] {
  const best = new Map<string, Subtitle>();
  for (const subtitle of subtitles) {
    const language = languageCode(subtitle.language);
    const known = best.get(language);
    if (known && !isBetter(subtitle, known)) continue;
    const name = NAMES.of(language);
    best.set(language, { ...subtitle, language, label: !name || name === language ? subtitle.label : name });
  }
  return [...best.values()].sort(
    (a, b) => Number(b.language === 'vi') - Number(a.language === 'vi') || a.label.localeCompare(b.label, 'vi'),
  );
}
