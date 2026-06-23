'use client';

import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { NavigationLink } from './navigation-link';

interface BackButtonProps {
    href: string;
    label: string;
    className?: string;
}

export function BackButton({ href, label, className = '' }: BackButtonProps) {
    return (
        <NavigationLink
            href={href}
            className={`cursor-pointer inline-flex items-center gap-3 text-zinc-400 hover:text-white transition-colors mb-8 group text-sm font-semibold ${className}`}
        >
            <div className="flex items-center justify-center w-8 h-8 rounded-full border border-zinc-700 group-hover:border-white/50 group-hover:bg-white/10 transition-all">
                <ArrowLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
            </div>
            <span>{label}</span>
        </NavigationLink>
    );
}
