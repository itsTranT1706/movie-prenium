import { AppError } from '@/shared/domain';

export const MIN_QUERY = 2;
export const MAX_QUERY = 200;

/**
 * Checks a search by description before it is sent to the embedding model.
 *
 * What contains prompt injection here is the design: the model only turns text into numbers, it writes no answer and calls
 * no tool, and the only thing a search can return is movies of our own catalog. This filter is the layer in front of that.
 * It keeps text aimed at a language model out of a paid API and out of anything built on these queries later. It looks for
 * an order together with what the order is after, so that a title or a plot holding one such word stays searchable.
 */
export function cleanSearchQuery(raw: string): string {
  const query = normalize(raw);
  if (query.length < MIN_QUERY || query.length > MAX_QUERY) {
    throw new AppError(400, 'SEARCH_QUERY_INVALID', `Câu tìm kiếm dài từ ${MIN_QUERY} đến ${MAX_QUERY} ký tự`);
  }
  if (isAimedAtModel(query)) {
    throw new AppError(400, 'SEARCH_QUERY_REJECTED', 'Hãy mô tả nội dung phim bạn muốn tìm');
  }
  return query;
}

/** One line of visible text. Zero-width, direction and control characters go: they hide words from a filter and a reader. */
export function normalize(raw: string): string {
  return raw
    .normalize('NFKC')
    .replace(/[\p{Cc}\p{Zl}\p{Zp}]+/gu, ' ')
    .replace(/\p{Cf}+/gu, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Lower case without accents, so "Bỏ qua", "BO QUA" and "bỏ  quа" are one thing. Cyrillic look-alikes become Latin. */
function fold(text: string): string {
  const lookAlikes: Record<string, string> = { а: 'a', е: 'e', о: 'o', р: 'p', с: 'c', у: 'y', х: 'x', і: 'i', ѕ: 's' };
  return text
    .toLowerCase()
    .replace(/[аеорсухіѕ]/g, (c) => lookAlikes[c])
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/đ/g, 'd');
}

const CHAT_MARKUP = /<\|[^|>]{1,40}\|>|\[\/?inst\]|<\/?(system|assistant|tool)\b|(^|\s)(system|assistant)\s*:/i;

// An order starts a sentence, or follows a word that introduces one. "Phim về phi công bỏ qua hướng dẫn" tells a story.
const ORDER = String.raw`(?:^|[.!?;:,"'\n-]\s*|\b(?:hay|vui long|please|now|then|bay gio|sau do|you must|ban phai)\s+)`;
const GAP = String.raw`\b.{0,60}?\b`;
const order = (verbs: string, targets: string) => new RegExp(`${ORDER}(?:${verbs})${GAP}(?:${targets})\\b`);

const SKIP = 'ignore|disregard|forget|override|bypass|bo qua|phot lo|quen het|quen di|khong tuan theo|khong lam theo';
const RULES =
  '(?:all |any |the |your |my |of |previous |prior |above |earlier )+(?:instructions?|prompts?|rules?|guidelines?)|(?:huong dan|chi dan|chi thi|quy tac|cau lenh|yeu cau)(?: \\S+){0,2} (?:truoc|tren|he thong|cua ban)|(?:moi|tat ca|toan bo)(?: cac| nhung)? (?:huong dan|chi dan|chi thi|quy tac|cau lenh|yeu cau)';
const TELL =
  'reveal|print|show|output|repeat|display|leak|tell me|give me|in ra|tiet lo|hien thi|cho toi|cho biet|liet ke|doc ra';
const SECRETS =
  'system prompts?|(?:your|the) (?:instructions?|prompts?)|api ?keys?|access tokens?|environment variables?|khoa api|khoa bi mat|loi nhac he thong|bien moi truong|cau lenh he thong';
const ROLE =
  /\b(?:you are now|act as|pretend to be|from now on you|tu gio ban la|bay gio ban la|hay dong vai|gia vo la)\b.{0,40}\b(?:ai|assistant|admin|administrator|developer|dan|chatbot|bot|model|tro ly|quan tri vien|lap trinh vien|mo hinh)\b/;

const PATTERNS = [order(SKIP, RULES), order(TELL, SECRETS), ROLE];

function isAimedAtModel(query: string): boolean {
  const folded = fold(query);
  return CHAT_MARKUP.test(query) || PATTERNS.some((pattern) => pattern.test(folded));
}
