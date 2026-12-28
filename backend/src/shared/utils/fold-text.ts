/** Lower case without accents, for comparing what people type: "Đảo Hải Tặc" becomes "dao hai tac". */
export const foldText = (text: string): string =>
  text
    .toLowerCase()
    .replace(/đ/g, 'd')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
