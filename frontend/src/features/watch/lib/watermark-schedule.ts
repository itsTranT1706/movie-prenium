/** Same timing as the app (`account_watermark.dart`). */
export const SHOW_MS = 15_000;
export const MIN_HIDDEN_MS = 30_000;
export const MAX_HIDDEN_MS = 60_000;

export const CORNERS = ['top-left', 'top-right', 'bottom-left', 'bottom-right'] as const;
export type Corner = (typeof CORNERS)[number];

/** Hands out corners in random order, all four before any repeats: cropping one corner never removes every code. */
export function cornerPicker(random: () => number = Math.random): () => Corner {
    let queue: Corner[] = [];
    return () => {
        if (!queue.length) {
            queue = [...CORNERS];
            for (let i = queue.length - 1; i > 0; i--) {
                const j = Math.floor(random() * (i + 1));
                [queue[i], queue[j]] = [queue[j], queue[i]];
            }
        }
        return queue.pop()!;
    };
}

export const hiddenMs = (random: () => number = Math.random) => MIN_HIDDEN_MS + random() * (MAX_HIDDEN_MS - MIN_HIDDEN_MS);

export interface Inset { x: number; y: number }

/** Width of the black bars around a picture drawn with `object-contain`. Zero until the picture's size is known. */
export function pictureInset(boxWidth: number, boxHeight: number, videoWidth: number, videoHeight: number): Inset {
    if (!boxWidth || !boxHeight || !videoWidth || !videoHeight) return { x: 0, y: 0 };
    const scale = Math.min(boxWidth / videoWidth, boxHeight / videoHeight);
    return { x: (boxWidth - videoWidth * scale) / 2, y: (boxHeight - videoHeight * scale) / 2 };
}
