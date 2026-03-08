'use client';


import { motion, useScroll, useTransform, useSpring } from 'framer-motion';
import { ChevronLeft, MoreVertical } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { NavigationLink } from '@/shared/components/ui/navigation-link';

interface MobileWatchPlayerProps {
    videoUrl: string;
    title: string;
    posterUrl?: string;
    movieId: string;
}

export function MobileWatchPlayer({ videoUrl, title, posterUrl, movieId }: MobileWatchPlayerProps) {
    const router = useRouter();

    const { scrollY } = useScroll();

    // Parallax & Scale effects
    const scale = useTransform(scrollY, [0, 200], [1, 0.95]);

    // Header overlay opacity (show when scrolled down)
    const headerOpacity = useTransform(scrollY, [100, 200], [0, 1]);

    const springScale = useSpring(scale, { stiffness: 300, damping: 30 });


    return (
        <div className="relative w-full z-50">
            {/* Sticky Header Overlay */}
            <motion.div
                style={{ opacity: headerOpacity }}
                className="fixed top-0 left-0 right-0 h-14 bg-black/90 backdrop-blur-md z-[60] flex items-center justify-between px-4 border-b border-white/5"
            >
                <NavigationLink href={`/movies/${movieId}`} className="p-2 -ml-2 text-white flex items-center">
                    <ChevronLeft className="w-6 h-6" />
                </NavigationLink>
                <div className="flex-1 text-center truncate px-2">
                    <span className="text-white text-sm font-medium truncate">{title}</span>
                </div>
                <button className="p-2 -mr-2 text-white">
                    <MoreVertical className="w-5 h-5" />
                </button>
            </motion.div>

            {/* Video Container */}
            <div className="sticky top-0 w-full bg-black z-40">
                <motion.div
                    style={{
                        scale: springScale,
                        y: 0,
                        borderRadius: 0,
                    }}
                    className="relative w-full aspect-video overflow-hidden shadow-2xl origin-top"
                >
                    {videoUrl ? (
                        <iframe
                            src={videoUrl}
                            className="w-full h-full object-cover"
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                            allowFullScreen
                            title={title}
                        />
                    ) : (
                        <div className="w-full h-full bg-black" />
                    )}

                    {/* Gradient Overlay for controls visibility */}
                    <div className="absolute top-0 w-full h-16 bg-gradient-to-b from-black/80 to-transparent pointer-events-none" />
                    <div className="absolute bottom-0 w-full h-16 bg-gradient-to-t from-black/80 to-transparent pointer-events-none" />

                    {/* Controls */}
                    <div className="absolute top-2 left-2 z-50">
                        <NavigationLink
                            href={`/movies/${movieId}`}
                            className="p-2 text-white/90 hover:text-white drop-shadow-md bg-black/20 rounded-full backdrop-blur-sm flex items-center justify-center"
                        >
                            <ChevronLeft className="w-6 h-6" />
                        </NavigationLink>
                    </div>


                </motion.div>
            </div>
        </div>
    );
}
