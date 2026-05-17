'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ChevronDown, Play, Plus, Info, Globe } from 'lucide-react';

const TOP_MOVIES = [
    {
        rank: '01',
        title: 'APEX',
        image: 'https://images.unsplash.com/photo-1536440136628-849c177e76a1?q=80&w=1925&auto=format&fit=crop',
        views: '38.2M views this week',
        category: '#1 in Movies'
    },
    {
        rank: '02',
        title: '180',
        image: 'https://images.unsplash.com/photo-1509281373149-e957c6296406?q=80&w=2069&auto=format&fit=crop',
        views: '24.5M views this week',
        category: '#2 in Movies'
    },
    {
        rank: '03',
        title: 'ROOMMATES',
        image: 'https://images.unsplash.com/photo-1594909122845-11baa439b7bf?q=80&w=2070&auto=format&fit=crop',
        views: '19.1M views this week',
        category: '#3 in Movies'
    },
    {
        rank: '04',
        title: 'THRASH',
        image: 'https://images.unsplash.com/photo-1485846234645-a62644f84728?q=80&w=2059&auto=format&fit=crop',
        views: '15.8M views this week',
        category: '#4 in Movies'
    }
];

export default function Top10ReviewsPage() {
    const subNavLinks = [
        { label: 'HOME', href: '/reviews', active: false },
        { label: 'TOP 10', href: '/reviews/top-10', active: true },
        { label: 'TRENDING', href: '/reviews/trending', active: false },
        { label: 'NEWS', href: '/reviews/news', active: false },
        { label: 'MOVIES', href: '/reviews/movies', active: false },
        { label: 'PODCASTS', href: '/reviews/podcasts', active: false },
    ];

    return (
        <main className="min-h-screen bg-[#141414] text-white font-sans pb-20">
            {/* --- Premium Curved Header --- */}
            {/* --- Premium Curved Header --- */}
            <header className="relative bg-[#a50914] pt-12 lg:pt-16 pb-24">
                <div className="container mx-auto px-4 relative z-10">
                    {/* Brand Branding (Tudum Style) */}
                    <div className="text-center mb-10 lg:mb-14 select-none">
                        <h2 className="text-4xl lg:text-6xl font-[900] tracking-[-0.05em] text-white leading-none">
                            PheREVIEWS
                        </h2>
                        <p className="text-[8px] lg:text-[10px] font-black tracking-[0.4em] text-white/70 mt-2 uppercase">
                            BY PHEPHIM
                        </p>
                    </div>

                    {/* Sub Navigation with Horizontal Line */}
                    <div className="relative max-w-5xl mx-auto mb-16">
                        <nav className="flex items-center justify-center gap-6 lg:gap-10 text-[9px] lg:text-[11px] font-black tracking-[0.15em] text-white/80 uppercase relative z-10 pb-1.5">
                            {subNavLinks.map((link) => (
                                <Link 
                                    key={link.label} 
                                    href={link.href}
                                    className={`hover:text-white transition-all relative pb-1.5 ${
                                        link.active ? 'text-white' : 'text-white/60'
                                    }`}
                                >
                                    {link.label}
                                    {link.active && (
                                        <div className="absolute bottom-0 left-0 w-full h-[3px] bg-white z-20"></div>
                                    )}
                                </Link>
                            ))}
                        </nav>
                        {/* The continuous thin line */}
                        <div className="absolute bottom-0 left-0 w-full h-[1px] bg-white/30 z-0"></div>
                    </div>

                    <div className="text-center max-w-4xl mx-auto">
                        {/* Filters in Red Header */}
                        <div className="flex flex-wrap justify-center gap-4 mb-8">
                            <button className="flex items-center gap-2 bg-black/20 border border-white/20 px-4 py-2 rounded-full text-xs font-bold hover:bg-black/40 transition-all">
                                Global <ChevronDown className="w-4 h-4" />
                            </button>
                            <button className="flex items-center gap-2 bg-black/20 border border-white/20 px-4 py-2 rounded-full text-xs font-bold hover:bg-black/40 transition-all">
                                Movies | English <ChevronDown className="w-4 h-4" />
                            </button>
                        </div>
                    </div>
                </div>

                {/* The Concave Curve Effect Wrapper (to handle overflow) */}
                <div className="absolute bottom-0 left-0 w-full h-16 overflow-hidden pointer-events-none">
                    <div className="absolute bottom-0 left-[-10%] w-[120%] h-32 bg-[#141414] rounded-[50%_50%_0_0] transform translate-y-1/2"></div>
                </div>
                
                {/* The Red "TOP 10" Artistic Ribbon - Centered on the boundary peak */}
                <div className="absolute bottom-8 lg:bottom-12 left-1/2 -translate-x-1/2 z-30 transform translate-y-1/2">
                    <div className="relative w-14 h-18 lg:w-20 lg:h-26 flex flex-col items-center justify-start pt-3 lg:pt-5">
                        {/* SVG Ribbon Shape with Concave Bottom */}
                        <svg 
                            className="absolute inset-0 w-full h-full text-[#e50914] filter drop-shadow-[0_10px_20px_rgba(0,0,0,0.6)]" 
                            viewBox="0 0 100 130" 
                            preserveAspectRatio="none"
                            fill="currentColor"
                        >
                            <path d="M0 0 H100 V130 Q50 115 0 130 Z" />
                        </svg>

                        {/* Ribbon Content */}
                        <div className="relative z-10 flex flex-col items-center">
                            <span className="text-[9px] lg:text-[11px] font-[900] tracking-[0.2em] text-white leading-none mb-1 shadow-sm">TOP</span>
                            <span className="text-3xl lg:text-5xl font-[900] text-white leading-none tracking-tighter shadow-sm">10</span>
                        </div>
                    </div>
                </div>
            </header>

            {/* --- Date Section --- */}
            <section className="pt-20 pb-8">
                <div className="container mx-auto px-4 text-center">
                    <p className="text-sm font-bold text-white/40 tracking-[0.3em] uppercase">
                        WEEK OF APRIL 20 - APRIL 26, 2026
                    </p>
                </div>
            </section>

            {/* --- Top 10 List --- */}
            <section className="pb-20">
                <div className="container mx-auto px-4 max-w-7xl">
                        <div className="flex flex-wrap justify-center lg:justify-start gap-8 lg:gap-10">
                        {TOP_MOVIES.map((movie) => (
                            <div key={movie.rank} className="relative group cursor-pointer flex-shrink-0 transition-all duration-500">
                                <div className="ml-12 lg:ml-16 relative">
                                    {/* Rank Number - Small, Professional Outline on top */}
                                    <div className="absolute -left-8 lg:-left-12 top-2 text-7xl lg:text-8xl font-black text-transparent select-none z-20 pointer-events-none transition-all duration-500 group-hover:scale-110" 
                                         style={{ 
                                            WebkitTextStroke: '1.5px rgba(255,255,255,0.8)',
                                            fontFamily: 'sans-serif',
                                         }}>
                                        {movie.rank}
                                    </div>
                                    
                                    {/* Movie Card Content (Fixed height, transitioning width to achieve Landscape) */}
                                    <div className="relative z-10 h-[240px] lg:h-[300px] w-[160px] lg:w-[200px] group-hover:w-[426px] lg:group-hover:w-[533px] rounded-sm overflow-hidden shadow-2xl transition-all duration-500 ease-in-out group-hover:shadow-red-600/40">
                                        <Image 
                                            src={movie.image} 
                                            alt={movie.title} 
                                            fill 
                                            className="object-cover object-center"
                                            priority
                                        />
                                        
                                        {/* Hover Overlay with content */}
                                        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-end p-4 lg:p-6">
                                            <div className="transform translate-y-4 group-hover:translate-y-0 transition-transform duration-500 delay-100">
                                                <h3 className="text-xl lg:text-3xl font-black mb-2 lg:mb-4 tracking-tighter italic drop-shadow-lg truncate">{movie.title}</h3>
                                                
                                                <div className="flex items-center gap-2 mb-4 whitespace-nowrap">
                                                    <span className="text-[10px] font-black text-green-500 uppercase">98% Match</span>
                                                    <span className="text-[10px] border border-white/40 px-1 font-bold">16+</span>
                                                    <span className="text-[10px] font-bold">4 Seasons</span>
                                                </div>

                                                <div className="flex gap-2">
                                                    <button className="p-2 lg:p-3 bg-white text-black rounded-full hover:bg-white/90 transition-all shadow-xl">
                                                        <Play className="w-3 h-3 lg:w-4 lg:h-4 fill-current" />
                                                    </button>
                                                    <button className="p-2 lg:p-3 bg-black/60 text-white border border-white/40 rounded-full hover:bg-black/80 transition-all">
                                                        <Plus className="w-3 h-3 lg:w-4 lg:h-4" />
                                                    </button>
                                                    <div className="ml-auto">
                                                        <button className="p-2 lg:p-3 bg-black/60 text-white border border-white/40 rounded-full hover:bg-black/80 transition-all">
                                                            <Info className="w-3 h-3 lg:w-4 lg:h-4" />
                                                        </button>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Movie Info below */}
                                    <div className="mt-6 whitespace-nowrap overflow-hidden">
                                        <div className="flex items-center gap-2 mb-1">
                                            <span className="text-[10px] font-black text-red-500 uppercase">{movie.category}</span>
                                        </div>
                                        <p className="text-xs font-bold text-white/40">{movie.views}</p>
                                    </div>
                                </div>
                            </div>
                        ))}
                        </div>
                </div>
            </section>

            {/* --- Stats Detail --- */}
            <section className="py-20 border-t border-white/10">
                <div className="container mx-auto px-4 max-w-6xl">
                    <h2 className="text-2xl font-black uppercase mb-8">TOP 10 MOVIES OVERVIEW</h2>
                    <div className="bg-white/5 rounded-lg p-8 text-center text-white/40 font-bold">
                        [Bảng chi tiết thông số: Ranking, Weeks in Top 10, Views, Runtime, Hours Viewed]
                        <p className="text-sm mt-4 italic underline cursor-pointer hover:text-white">Xem chi tiết dữ liệu thô</p>
                    </div>
                </div>
            </section>
        </main>
    );
}
