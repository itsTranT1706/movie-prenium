// Function to convert Roman numerals to integers
function romanToInt(roman: string): number {
  const romanMap: Record<string, number> = {
    'I': 1, 'V': 5, 'X': 10, 'L': 50, 'C': 100, 'D': 500, 'M': 1000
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
  private static readonly REGEX = /[\s\-\:\(\[]+(Season|Phần|Mùa|Part)\s*([0-9]+|[IVXLCDM]+)[\]\)]*$/i;

  /**
   * Tries to parse the base name and season number from a movie title.
   * @param title The full title of the movie (e.g., "Stranger Things Season 2")
   * @returns The base name and season number, or null if it doesn't look like a multi-season show.
   */
  public static parseTitle(title: string): GroupingResult {
    const match = title.match(this.REGEX);
    
    if (!match) {
      return { baseName: title, seasonNumber: null };
    }

    const [fullMatch, , seasonStr] = match;
    const baseName = title.replace(fullMatch, '').trim();
    
    // Try to parse season number
    let seasonNumber: number;
    if (/^\d+$/.test(seasonStr)) {
      seasonNumber = parseInt(seasonStr, 10);
    } else {
      // Is it a roman numeral?
      seasonNumber = romanToInt(seasonStr);
    }

    return { baseName, seasonNumber };
  }

  /**
   * Generates a simple slug from a name.
   * Note: This is a basic implementation; in a real system, you'd want a more robust slugger.
   */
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
