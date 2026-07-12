function romanToInt(roman: string): number {
  const romanMap: Record<string, number> = {
    I: 1,
    V: 5,
    X: 10,
    L: 50,
    C: 100,
    D: 500,
    M: 1000,
  };

  let result = 0;
  let prevValue = 0;

  for (let i = roman.length - 1; i >= 0; i--) {
    const currentValue = romanMap[roman[i].toUpperCase()];
    if (currentValue < prevValue) {
      result -= currentValue;
    } else {
      result += currentValue;
    }
    prevValue = currentValue;
  }
  return result;
}

interface GroupingResult {
  baseName: string;
  seasonNumber: number | null;
}

export class CollectionGroupingService {
  private static readonly REGEX =
    /[\s\-\:\(\[]+(Season|Phần|Mùa|Part)\s*([0-9]+|[IVXLCDM]+)[\]\)]*$/i;

  public static parseTitle(title: string): GroupingResult {
    const match = title.match(this.REGEX);

    if (!match) {
      return { baseName: title, seasonNumber: null };
    }

    const [fullMatch, , seasonStr] = match;
    const baseName = title.replace(fullMatch, '').trim();

    let seasonNumber: number;
    if (/^\d+$/.test(seasonStr)) {
      seasonNumber = parseInt(seasonStr, 10);
    } else {
      seasonNumber = romanToInt(seasonStr);
    }

    return { baseName, seasonNumber };
  }

  public static generateSlug(name: string): string {
    return name
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^\w\s-]/g, '')
      .replace(/\s+/g, '-')
      .trim();
  }
}
