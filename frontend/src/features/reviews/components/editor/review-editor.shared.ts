export type BlockType = 'text' | 'image' | 'video' | 'grid';

export interface ContentBlock {
    id: string;
    type: BlockType;
    value: any;
}

export const TAB_COLORS = {
    'review-phim': '#e50914', // Red
    'top-phim': '#004d37',    // Green
    'what-to-watch': '#0071eb' // Blue
};

export function getYouTubeID(url: string) {
    if (!url) return '';
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
    const match = url.match(regExp);
    return (match && match[2].length === 11) ? match[2] : url;
}
