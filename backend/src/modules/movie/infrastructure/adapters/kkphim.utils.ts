/**
 * Shared utilities for KKPhim adapters
 */
export const KKPhimUtils = {
  /**
   * Parse episode number from title like "Tập 01" or "1"
   */
  parseEpisodeNumber(name: string, fallbackIndex: number): number {
    const match = name?.match(/\d+/);
    return match ? parseInt(match[0], 10) : fallbackIndex + 1;
  },

  /**
   * Parse language from server name
   * Examples: "#Hà Nội (Vietsub)", "#Hà Nội (Lồng Tiếng)", "#Hà Nội (Thuyết Minh)"
   */
  parseLanguage(serverName: string): string {
    const languages = [
      'Vietsub',
      'Thuyết Minh',
      'Lồng Tiếng',
      'Engsub',
      'Hà Nội (Engsub)',
    ];

    for (const lang of languages) {
      if (serverName.includes(lang)) return lang;
    }

    // Special cases for KKPhim server naming
    if (serverName.includes('Hà Nội')) return 'Thuyết Minh';

    return 'Vietsub'; // Default fallback
  },
};
