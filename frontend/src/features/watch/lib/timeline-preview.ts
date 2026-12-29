/** A small picture of one moment: a tile of a bigger sheet. */
export interface PreviewTile {
    start: number;
    end: number;
    url: string;
    x: number;
    y: number;
    width: number;
    height: number;
}

const seconds = (stamp: string) => stamp.split(':').reduce((total, part) => total * 60 + Number(part), 0);

/** Reads a WebVTT file whose cues are `sheet.jpg#xywh=x,y,w,h`; sheets are next to the file at [vttUrl]. */
export function parsePreview(vtt: string, vttUrl: string): PreviewTile[] {
    const cue = /([\d:.]+) --> ([\d:.]+)[^\n]*\n(\S+)#xywh=(\d+),(\d+),(\d+),(\d+)/g;
    return Array.from(vtt.replace(/\r/g, '').matchAll(cue), ([, start, end, file, x, y, width, height]) => ({
        start: seconds(start), end: seconds(end), url: new URL(file, vttUrl).href, x: Number(x), y: Number(y), width: Number(width), height: Number(height),
    }));
}

/** The picture of a moment. Past the last one, by a rounding error, it is the last. */
export function previewAt(tiles: PreviewTile[], time: number): PreviewTile | null {
    return tiles.find((tile) => time < tile.end) ?? tiles.at(-1) ?? null;
}

/** The pictures of one of our own videos. They are next to its playlist and open with the same signature. Empty when it has none. */
export async function loadPreview(playlistUrl: string, signal: AbortSignal): Promise<PreviewTile[]> {
    try {
        const url = new URL('preview/index.vtt', playlistUrl).href;
        const response = await fetch(url, { signal });
        return response.ok ? parsePreview(await response.text(), url) : [];
    } catch {
        return [];
    }
}
