/**
 * Short audio/subtitle label for a server name, used on the watch and profile pages.
 * Example: "#Hà Nội (Vietsub)" -> "Vietsub". Unknown names are returned unchanged.
 */
export function getServerShortLabel(name?: string): string | undefined {
    if (!name) return undefined;
    const lowerName = name.toLowerCase();

    if (lowerName.includes('vietsub') || lowerName.includes('viet sub')) return 'Vietsub';
    if (lowerName.includes('thuyết minh') || lowerName.includes('thuyet minh')) return 'Thuyết minh';
    if (lowerName.includes('lồng tiếng') || lowerName.includes('long tieng')) return 'Lồng tiếng';
    if (lowerName.includes('engsub') || lowerName.includes('eng sub')) return 'Engsub';
    if (lowerName.includes('raw')) return 'Raw';

    // Try to extract text in parentheses
    const parenMatch = name.match(/\(([^)]+)\)/);
    if (parenMatch) return parenMatch[1];

    return name;
}

/**
 * Server label for continue-watching cards. Like getServerShortLabel, but hides
 * bare "server1"-style names and capitalizes unknown names.
 * Example: "#Hà Nội (Vietsub)" -> "Vietsub"
 */
export function getServerCardLabel(serverName?: string): string | undefined {
    if (!serverName) return undefined;

    const name = serverName.toLowerCase();

    // Check for subtitle types in the server name
    if (name.includes('vietsub') || name.includes('viet sub')) return 'Vietsub';
    if (name.includes('thuyết minh') || name.includes('thuyet minh')) return 'Thuyết minh';
    if (name.includes('lồng tiếng') || name.includes('long tieng')) return 'Lồng tiếng';
    if (name.includes('engsub') || name.includes('eng sub')) return 'Engsub';
    if (name.includes('raw')) return 'Raw';

    // If contains server + number only (like "server1"), hide it
    if (/^server\s*\d+$/i.test(name.trim())) {
        return undefined;
    }

    // Try to extract text in parentheses like "(Vietsub)" or "(Thuyết minh)"
    const parenMatch = serverName.match(/\(([^)]+)\)/);
    if (parenMatch) {
        return parenMatch[1]; // Return content inside parentheses
    }

    // Return original with first letter capitalized
    return serverName.charAt(0).toUpperCase() + serverName.slice(1);
}

/**
 * Format seconds into friendly hours/minutes string
 * Example: 3960s -> 66m -> "1h 06m"
 * Example: 1150s -> 19m -> "19m"
 */
export function formatWatchDuration(seconds?: number): string {
    if (seconds === undefined || seconds === null) return '0m';
    const totalMinutes = Math.round(seconds / 60);
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;

    if (hours > 0) {
        return `${hours}h ${minutes.toString().padStart(2, '0')}m`;
    }
    return `${minutes}m`;
}
