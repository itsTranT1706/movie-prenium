import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}

export function formatServerName(name?: string): string {
    if (!name) return 'Server';
    const lowerName = name.toLowerCase();

    if (lowerName.includes('vietsub') || lowerName.includes('viet sub')) return 'Vietsub';
    if (lowerName.includes('thuyết minh') || lowerName.includes('thuyet minh') || lowerName.includes('tm')) return 'Thuyết minh';
    if (lowerName.includes('lồng tiếng') || lowerName.includes('long tieng')) return 'Lồng tiếng';
    if (lowerName.includes('engsub') || lowerName.includes('eng sub')) return 'Engsub';
    if (lowerName.includes('raw')) return 'Raw';

    const parenMatch = name.match(/\(([^)]+)\)/);
    if (parenMatch) {
        const inside = parenMatch[1].toLowerCase();
        if (inside.includes('vietsub')) return 'Vietsub';
        if (inside.includes('thuyết minh') || inside.includes('tm')) return 'Thuyết minh';
        if (inside.includes('lồng tiếng') || inside.includes('long tieng')) return 'Lồng tiếng';
        return parenMatch[1];
    }

    return name.replace(/^#/, '');
}
