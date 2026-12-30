import type Hls from 'hls.js';

export interface QualityState {
    /** Names such as '1080p', best first; empty when the video has only one. */
    options: string[];
    /** What the viewer picked, or 'auto'. */
    chosen: string;
    /** What is on the screen now. */
    playing: string | null;
}

export const AUTO_QUALITY = 'auto';
export const NO_QUALITY: QualityState = { options: [], chosen: AUTO_QUALITY, playing: null };

const STORAGE_KEY = 'phephim_video_quality';
const HEIGHTS = [2160, 1440, 1080, 720, 480, 360];

/** Films made before 360p was dropped still have it: the player may use it on a bad connection, but it is not offered. */
const LOWEST_OFFERED = 480;

type Level = { width: number; height: number };

/** A wide film of 1920x800 is 1080p, although it has only 800 lines. */
export function qualityName({ width, height }: Level): string {
    const format = HEIGHTS.find((h) => height >= h || width >= ((h * 16) / 9) * 0.95);
    return `${format ?? height}p`;
}

/** The level for a choice: that quality, else the best one below it, else the lowest. -1 leaves it to the player. */
export function levelFor(levels: Level[], choice: string): number {
    const wanted = parseInt(choice, 10);
    if (!wanted || levels.length === 0) return -1;
    const height = (level: Level) => parseInt(qualityName(level), 10);
    const order = levels.map((level, index) => ({ index, height: height(level) })).sort((a, b) => b.height - a.height || b.index - a.index);
    return (order.find((level) => level.height <= wanted) ?? order[order.length - 1]).index;
}

/** The levels above `max`, last first, so that removing one does not move the next. The lowest quality always stays. */
export function levelsAbove(levels: Level[], max: number): number[] {
    const heights = levels.map((level) => parseInt(qualityName(level), 10));
    const limit = Math.max(max, Math.min(...heights));
    return heights.flatMap((height, index) => (height > limit ? [index] : [])).reverse();
}

export function savedQuality(): string {
    try {
        return localStorage.getItem(STORAGE_KEY) ?? AUTO_QUALITY;
    } catch {
        return AUTO_QUALITY;
    }
}

export function saveQuality(choice: string): void {
    try {
        localStorage.setItem(STORAGE_KEY, choice);
    } catch {
        // Storage is full or blocked: the choice lasts for this video only.
    }
}

/** Reports the qualities of a video and starts it with the one the viewer picked last time. */
export function watchQuality(hls: Hls, events: typeof Hls.Events, onQuality: (quality: QualityState) => void): void {
    const report = () => {
        const options = [...new Set(hls.levels.map(qualityName))].filter((name) => parseInt(name, 10) >= LOWEST_OFFERED).sort((a, b) => parseInt(b, 10) - parseInt(a, 10));
        const now = hls.levels[hls.currentLevel];
        // This video may not have the saved quality: then the one that stands in for it is marked.
        const picked = hls.levels[levelFor(hls.levels, savedQuality())];
        onQuality({ options: options.length > 1 ? options : [], chosen: picked ? qualityName(picked) : AUTO_QUALITY, playing: now ? qualityName(now) : null });
    };
    hls.on(events.MANIFEST_PARSED, () => {
        const level = levelFor(hls.levels, savedQuality());
        if (level >= 0) hls.loadLevel = level;
        report();
    });
    hls.on(events.LEVEL_SWITCHED, report);
}

/** Takes effect after the piece of video that is playing; 'auto' follows the speed of the connection. */
export function chooseQuality(hls: Hls, choice: string): void {
    saveQuality(choice);
    hls.nextLevel = levelFor(hls.levels, choice);
}

/** 'Tự động (1080p)' while the player decides, else the quality itself. */
export const qualityLabel = (choice: string, playing: string | null) =>
    choice === AUTO_QUALITY ? `Tự động${playing ? ` (${playing})` : ''}` : choice;
