const NAMED: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };

/**
 * Text from a movie provider, which arrives with HTML entities ("O&#039;Brien"), as plain text for React to render.
 * Use it instead of dangerouslySetInnerHTML: whatever markup the provider sends is shown, never run.
 */
export function decodeEntities(text: string): string {
    return text.replace(/&(?:#(\d{1,7})|#x([\da-f]{1,6})|([a-z]+));/gi, (match, dec, hex, name) => {
        if (name) return NAMED[name.toLowerCase()] ?? match;
        const code = dec ? parseInt(dec, 10) : parseInt(hex, 16);
        return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : match;
    });
}
