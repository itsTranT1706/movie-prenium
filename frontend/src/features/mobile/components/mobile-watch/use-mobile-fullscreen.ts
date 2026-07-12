'use client';

import { useState, useEffect, useCallback } from 'react';

export function useMobileFullscreen() {
    const [isFullscreen, setIsFullscreen] = useState(false);
    const [isFakeFullscreen, setIsFakeFullscreen] = useState(false);
    const activeFullscreen = isFullscreen || isFakeFullscreen;

    // Listen for native fullscreen changes
    useEffect(() => {
        const handleFullscreenChange = () => {
            const isNativeFullscreen = !!(
                document.fullscreenElement ||
                (document as any).webkitFullscreenElement ||
                (document as any).mozFullScreenElement ||
                (document as any).msFullscreenElement
            );
            setIsFullscreen(isNativeFullscreen);

            const screenObj = window.screen as any;
            if (isNativeFullscreen) {
                if (screenObj?.orientation?.lock) {
                    screenObj.orientation.lock('landscape').catch(() => {});
                }
            } else {
                if (screenObj?.orientation?.unlock) {
                    try { screenObj.orientation.unlock(); } catch {}
                }
            }
        };

        document.addEventListener('fullscreenchange', handleFullscreenChange);
        document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
        document.addEventListener('mozfullscreenchange', handleFullscreenChange);
        document.addEventListener('MSFullscreenChange', handleFullscreenChange);

        return () => {
            document.removeEventListener('fullscreenchange', handleFullscreenChange);
            document.removeEventListener('webkitfullscreenchange', handleFullscreenChange);
            document.removeEventListener('mozfullscreenchange', handleFullscreenChange);
            document.removeEventListener('MSFullscreenChange', handleFullscreenChange);
        };
    }, []);

    // Body scroll lock for fake fullscreen
    useEffect(() => {
        document.body.style.overflow = isFakeFullscreen ? 'hidden' : '';
        return () => { document.body.style.overflow = ''; };
    }, [isFakeFullscreen]);

    // Data attribute for CSS
    useEffect(() => {
        if (activeFullscreen) {
            document.documentElement.setAttribute('data-player-fullscreen', 'true');
            document.body.classList.add('player-fullscreen');
        } else {
            document.documentElement.removeAttribute('data-player-fullscreen');
            document.body.classList.remove('player-fullscreen');
        }
        return () => {
            document.documentElement.removeAttribute('data-player-fullscreen');
            document.body.classList.remove('player-fullscreen');
        };
    }, [activeFullscreen]);

    const toggleFullscreen = useCallback(async () => {
        const wrapper = document.getElementById('mobile-video-wrapper');
        if (!wrapper) return;

        if (activeFullscreen) {
            if (isFullscreen) {
                if (document.exitFullscreen) await document.exitFullscreen();
                else if ((document as any).webkitExitFullscreen) await (document as any).webkitExitFullscreen();
                else if ((document as any).mozCancelFullScreen) await (document as any).mozCancelFullScreen();
                else if ((document as any).msExitFullscreen) await (document as any).msExitFullscreen();
            } else {
                setIsFakeFullscreen(false);
            }
        } else {
            try {
                if (wrapper.requestFullscreen) {
                    await wrapper.requestFullscreen();
                } else if ((wrapper as any).webkitRequestFullscreen) {
                    await (wrapper as any).webkitRequestFullscreen();
                } else {
                    setIsFakeFullscreen(true);
                }
            } catch {
                setIsFakeFullscreen(true);
            }
        }
    }, [activeFullscreen, isFullscreen]);

    return {
        isFullscreen,
        isFakeFullscreen,
        activeFullscreen,
        setFullscreen: setIsFullscreen,
        setFakeFullscreen: setIsFakeFullscreen,
        toggleFullscreen,
    };
}