/**
 * Format language string into short pill labels (e.g., VS, TM, LT, PĐ, ES)
 */
export function formatLanguageBadges(lang?: string, isBilingual?: boolean): string[] {
    if (!lang) return [];
    const badges: string[] = [];
    const l = lang.toLowerCase();
    
    // Song Ngữ badge is now combined with quality badge, so we don't display it here
    // if (isBilingual || l.includes('song ngữ')) badges.push('Song Ngữ');

    if (l.includes('vietsub')) badges.push('P.Đề');
    if (l.includes('thuyết minh') || l.includes('thuyet minh') || l.includes('hà nội') || l.includes('ha noi')) badges.push('TM');
    if (l.includes('lồng tiếng') || l.includes('long tieng')) badges.push('LT');
    if (l.includes('phụ đề') || l.includes('phu de')) badges.push('P.Đề');
    if (l.includes('engsub') || l.includes('english')) badges.push('ES');
    
    // Deduplicate in case fallback names like "Hà Nội" and "Thuyết Minh" both exist
    return Array.from(new Set(badges));
}

/**
 * Get standard background color for a language badge type
 */
export function getBadgeColor(type: string): string {
    switch (type) {
        case 'Song Ngữ': return 'bg-gradient-to-r from-amber-500 to-orange-600 text-white';
        case 'TM': return 'bg-[#E50914]'; // Red for Thuyết Minh
        case 'LT': return 'bg-[#2563eb]'; // Blue for Lồng Tiếng
        case 'ES': return 'bg-[#10b981]'; // Green for Engsub
        case 'P.Đề':
        default: return 'bg-[#1f1f1f]'; // Dark for Vietsub/Phụ Đề
    }
}
