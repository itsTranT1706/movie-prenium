import { foldText } from './fold-text';

/** "Đỉnh cao của Sử thi!" becomes "dinh-cao-cua-su-thi". */
export const slugify = (text: string): string =>
  foldText(text)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
