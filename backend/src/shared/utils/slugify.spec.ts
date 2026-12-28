import { slugify } from './slugify';

it.each([
  ['Đỉnh cao của Sử thi!', 'dinh-cao-cua-su-thi'],
  ['  Dune: Part Two - 2024  ', 'dune-part-two-2024'],
  ['ĐỪNG ĐỤNG VÀO TÔI', 'dung-dung-vao-toi'],
  ['***', ''],
])('slugify(%j) is %j', (text, slug) => expect(slugify(text)).toBe(slug));
