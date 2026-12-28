import { isLatin } from './is-latin';

it.each(['Song Kang-ho', 'Đặng Lệ Quân', "Lupita Nyong'o", 'Renée Zellweger', 'R2-D2'])('%s is Latin', (name) =>
  expect(isLatin(name)).toBe(true),
);
it.each(['송강호', '鄧麗君', 'Том Хэнкс', 'Kim 김', '', '  ', undefined, null])('%s is not', (name) =>
  expect(isLatin(name)).toBe(false),
);
