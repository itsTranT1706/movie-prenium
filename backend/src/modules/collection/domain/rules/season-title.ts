const SEASON = /[\s\-:([]+(?:Season|Phần|Mùa|Part)\s*(\d+|[IVXLCDM]+)[\])]*$/i;
const ROMAN: Record<string, number> = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 };

/** "Squid Game (Phần 2)" is season 2 of "Squid Game". Without a season the title is the name. */
export function parseSeasonTitle(title: string): { name: string; season: number | null } {
  const match = SEASON.exec(title);
  if (!match) return { name: title, season: null };
  const [suffix, number] = match;
  return { name: title.slice(0, -suffix.length).trim(), season: /^\d+$/.test(number) ? Number(number) : roman(number) };
}

function roman(text: string): number {
  const values = [...text.toUpperCase()].map((letter) => ROMAN[letter]);
  return values.reduce((sum, value, i) => sum + (value < (values[i + 1] ?? 0) ? -value : value), 0);
}
