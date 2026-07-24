import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}

export function formatServerName(name?: string): string {
    if (!name || name.trim() === '') return 'Server';
    
    const lowerName = name.toLowerCase().trim();

    // Check for Vietnamese subtitles
    if (lowerName.includes('vietsub') || 
        lowerName.includes('viet sub') || 
        lowerName.includes('vi') ||
        lowerName.includes('vietnamese sub')) {
        return 'Vietsub';
    }
    
    // Check for Vietnamese dubbing
    if (lowerName.includes('thuyết minh') || 
        lowerName.includes('thuyet minh') || 
        lowerName.includes('tm') ||
        lowerName.includes('voice over')) {
        return 'Thuyết minh';
    }
    
    // Check for Vietnamese voiceover/dubbing
    if (lowerName.includes('lồng tiếng') || 
        lowerName.includes('long tieng') ||
        lowerName.includes('dubbing')) {
        return 'Lồng tiếng';
    }
    
    // Check for English subtitles
    if (lowerName.includes('engsub') || 
        lowerName.includes('eng sub') ||
        lowerName.includes('english sub')) {
        return 'Engsub';
    }
    
    // Check for raw/no subtitles
    if (lowerName.includes('raw') || lowerName.includes('no sub')) {
        return 'Raw';
    }

    // Try to extract from parentheses (e.g., "Server 1 (Vietsub)")
    const parenMatch = name.match(/\(([^)]+)\)/);
    if (parenMatch) {
        const inside = parenMatch[1].toLowerCase().trim();
        if (inside.includes('vietsub') || inside.includes('vi')) return 'Vietsub';
        if (inside.includes('thuyết minh') || inside.includes('tm')) return 'Thuyết minh';
        if (inside.includes('lồng tiếng')) return 'Lồng tiếng';
        if (inside.includes('engsub')) return 'Engsub';
        return parenMatch[1];
    }

    // Try to extract from dash separator (e.g., "Vietsub - HD")
    if (name.includes('-')) {
        const parts = name.split('-').map(p => p.trim());
        for (const part of parts) {
            const partLower = part.toLowerCase();
            if (partLower.includes('vietsub') || partLower === 'vi') return 'Vietsub';
            if (partLower.includes('thuyết minh') || partLower === 'tm') return 'Thuyết minh';
            if (partLower.includes('engsub')) return 'Engsub';
        }
    }

    // Clean up server name by removing common prefixes
    const cleaned = name.replace(/^(#|server\s*)/i, '').trim();
    
    // If the cleaned name is just a number, return "Server N"
    if (/^\d+$/.test(cleaned)) {
        return `Server ${cleaned}`;
    }

    return cleaned || 'Server';
}

export function cleanHtml(htmlStr: string): string {
    if (!htmlStr) return '';
    
    let text = htmlStr;
    
    // 1. Decode common HTML entities
    const entities: Record<string, string> = {
      '&quot;': '"',
      '&ldquo;': '“',
      '&rdquo;': '”',
      '&amp;': '&',
      '&lt;': '<',
      '&gt;': '>',
      '&nbsp;': ' ',
      '&apos;': "'",
      '&rsquo;': "'",
      '&#39;': "'",
      '&#039;': "'",
      '&#x27;': "'",
      '&#x2F;': '/',
      '&ndash;': '–',
      '&mdash;': '—'
    };
    
    text = text.replace(/&[a-zA-Z0-9#x]+;/g, (match) => {
      return entities[match] || match;
    });

    // 2. Strip HTML tags but preserve clean spacing/newlines
    text = text
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/p>/gi, '\n\n')
      .replace(/<[^>]+>/g, '') // Strip all other tags
      .trim();

    // 3. Normalize multiple consecutive newlines down to max 2
    text = text.replace(/\n{3,}/g, '\n\n');
    
    return text;
}
