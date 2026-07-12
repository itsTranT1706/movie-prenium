'use client';

import React from 'react';
import { cn } from '@/shared/lib/utils';

interface ParticleBurstProps {
    particles: Array<{ id: number; angle: number; distance: number; size: number; delay: number; color: string }>;
    className?: string;
}

export function ParticleBurst({ particles, className }: ParticleBurstProps) {
    return (
        <>
            {particles.map((p) => {
                const rad = (p.angle * Math.PI) / 180;
                const x = Math.cos(rad) * p.distance;
                const y = Math.sin(rad) * p.distance;
                return (
                    <span
                        key={p.id}
                        className={cn(
                            "absolute rounded-full pointer-events-none animate-particle-pop z-[1000]",
                            p.color,
                            className
                        )}
                        style={{
                            left: '50%',
                            top: '50%',
                            width: `${p.size}px`,
                            height: `${p.size}px`,
                            marginLeft: `${-p.size / 2}px`,
                            marginTop: `${-p.size / 2}px`,
                            '--pop-x': `${x}px`,
                            '--pop-y': `${y}px`,
                            animationDelay: `${p.delay}s`,
                        } as React.CSSProperties}
                    />
                );
            })}
        </>
    );
}