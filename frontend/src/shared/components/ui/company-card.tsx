'use client';

import React from 'react';
import Link from 'next/link';
import { Building2 } from 'lucide-react';

export interface CompanyCardProps {
    id: string;
    externalId?: string;
    name: string;
    logoUrl?: string | null;
    originCountry?: string | null;
    className?: string;
}

export function CompanyCard({ id, externalId, name, logoUrl, originCountry, className = '' }: CompanyCardProps) {
    const targetId = externalId || id;

    return (
        <Link
            href={`/production-companies/${targetId}`}
            className={`group relative flex flex-col items-center justify-between bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 hover:border-white/20 backdrop-blur-md rounded-lg p-3.5 sm:p-5 aspect-[3/4] w-full transition-all duration-200 overflow-hidden cursor-pointer ${className}`}
        >
            {/* Top ambient glow */}
            <div className="absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-white/[0.05] to-transparent opacity-60 group-hover:opacity-100 transition-opacity pointer-events-none" />

            {/* Logo Area */}
            <div className="w-full flex-1 flex items-center justify-center p-1.5 relative z-10 my-auto">
                {logoUrl ? (
                    <img
                        src={logoUrl}
                        alt={name}
                        className="max-h-16 sm:max-h-20 md:max-h-24 max-w-[85%] object-contain filter brightness-0 invert opacity-80 group-hover:opacity-100 transition-opacity duration-200 drop-shadow"
                    />
                ) : (
                    <Building2 className="w-10 h-10 text-zinc-500 group-hover:text-zinc-300 transition-colors" />
                )}
            </div>

            {/* Bottom details (Name + Country Tag) */}
            <div className="flex flex-col items-center gap-1.5 w-full z-10 shrink-0 mb-0.5">
                <h3 className="font-normal text-xs sm:text-sm text-zinc-300 group-hover:text-white text-center line-clamp-1 w-full transition-colors px-0.5">
                    {name}
                </h3>

                {originCountry ? (
                    <span className="text-[10px] bg-white/10 text-zinc-300 group-hover:text-white border border-white/10 font-medium uppercase tracking-wider px-2 py-0.5 rounded backdrop-blur-sm transition-all">
                        {originCountry}
                    </span>
                ) : (
                    <div className="h-4" />
                )}
            </div>
        </Link>
    );
}
