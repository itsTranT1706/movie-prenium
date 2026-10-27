export function normalizeTitle(s: string | null | undefined): string {
  return (s ?? '')
    .toLowerCase()
    .replace(/đ/g, 'd')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function parseMinutes(time: string | null | undefined): number | null {
  if (!time) return null;
  const t = time.toLowerCase();
  const h = /(\d+)\s*(giờ|gio|h)(?![a-zà-ỹ])/.exec(t);
  const m = /(\d+)\s*(phút|phut|min|m)(?![a-zà-ỹ])/.exec(t);
  let total: number;
  if (h || m) total = (h ? +h[1] * 60 : 0) + (m ? +m[1] : 0);
  else if (/^\s*\d+\s*$/.test(t)) total = +t;
  else return null;
  return total > 0 ? total : null;
}

export function stripHtml(s: string | null | undefined): string {
  return (s ?? '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/\s+/g, ' ')
    .trim();
}
