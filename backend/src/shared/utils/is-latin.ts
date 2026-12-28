/** Letters of any alphabet but Latin. Accents, digits and punctuation belong to every alphabet. */
const OTHER_LETTER = /(?!\p{Script=Latin})\p{L}/u;

/** Whether our users can read a name: "Song Kang-ho" and "Đặng Lệ Quân", not "송강호". */
export const isLatin = (name?: string | null): name is string => !!name?.trim() && !OTHER_LETTER.test(name);
