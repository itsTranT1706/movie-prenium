import { useSyncExternalStore } from 'react';

const KEY = 'phephim_episode_pictures';
const listeners = new Set<() => void>();

/** Pictures are shown until the viewer turns them off. */
export function readEpisodePictures(storage: Pick<Storage, 'getItem'>): boolean {
    try {
        return storage.getItem(KEY) !== 'off';
    } catch {
        return true;
    }
}

function subscribe(listener: () => void) {
    listeners.add(listener);
    window.addEventListener('storage', listener);
    return () => {
        listeners.delete(listener);
        window.removeEventListener('storage', listener);
    };
}

let unsaved: boolean | null = null;

function setEpisodePictures(on: boolean) {
    try {
        localStorage.setItem(KEY, on ? 'on' : 'off');
        unsaved = null;
    } catch {
        unsaved = on; // Storage is blocked: the choice lasts as long as the page.
    }
    listeners.forEach((listener) => listener());
}

/** Whether lists of episodes show pictures. One choice for every list, remembered in this browser. */
export function useEpisodePictures(): [boolean, (on: boolean) => void] {
    const on = useSyncExternalStore(subscribe, () => unsaved ?? readEpisodePictures(localStorage), () => true);
    return [on, setEpisodePictures];
}
