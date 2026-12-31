const VIETNAMESE = /^vie?([-_]|$)/i;

/**
 * What a movie we host can be heard and read in, written as KKPhim writes it ("Vietsub + Lồng Tiếng + Thuyết Minh"),
 * so that badges and filters treat both alike. Null when it has nothing Vietnamese.
 */
export function languageNote(audio: string[], subtitleLanguages: string[]): string | null {
  const has = (kind: string) => audio.some((label) => label.normalize('NFC').toLowerCase().includes(kind));
  const parts = [
    subtitleLanguages.some((language) => VIETNAMESE.test(language.trim())) && 'Vietsub',
    has('lồng tiếng') && 'Lồng Tiếng',
    has('thuyết minh') && 'Thuyết Minh',
  ].filter(Boolean);
  return parts.length ? parts.join(' + ') : null;
}
