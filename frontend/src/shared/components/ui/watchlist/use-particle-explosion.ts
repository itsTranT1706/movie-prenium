'use client';

import { useState, useCallback } from 'react';

interface Particle {
    id: number;
    angle: number;
    distance: number;
    size: number;
    delay: number;
    color: string;
}

export function useParticleExplosion() {
    const [particles, setParticles] = useState<Particle[]>([]);

    const triggerExplosion = useCallback(() => {
        const colors = ['bg-rose-500', 'bg-amber-400', 'bg-red-500', 'bg-pink-500', 'bg-yellow-300', 'bg-rose-400'];
        const newParticles = Array.from({ length: 12 }).map((_, idx) => ({
            id: Date.now() + idx + Math.random(),
            angle: (idx * 30) + Math.random() * 15,
            distance: 30 + Math.random() * 30,
            size: 4 + Math.random() * 3,
            delay: Math.random() * 0.05,
            color: colors[Math.floor(Math.random() * colors.length)]
        }));

        setParticles(newParticles);
        setTimeout(() => setParticles([]), 850);
    }, []);

    return { particles, triggerExplosion };
}