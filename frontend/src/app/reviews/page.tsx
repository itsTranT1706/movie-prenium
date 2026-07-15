'use client';

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Loader2 } from 'lucide-react';
import Link from 'next/link';
import { SpotlightLayout } from '@/features/reviews/components/SpotlightLayout';
import { SidebarListLayout } from '@/features/reviews/components/SidebarListLayout';
import { CountdownLayout } from '@/features/reviews/components/CountdownLayout';
import { GridLayout } from '@/features/reviews/components/GridLayout';
import { reviewService, ReviewCategory } from '@/features/reviews/api/review.service';


import { reviewSectionService, ReviewSection } from '@/features/reviews/api/review-section.service';

const DEFAULT_COLOR = '#004d37';

export default function ReviewsPage() {
    const [categories, setCategories] = useState<ReviewCategory[]>([]);
    const [currentCategory, setCurrentCategory] = useState<ReviewCategory | null>(null);
    const [sections, setSections] = useState<ReviewSection[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadInitialData();
    }, []);

    useEffect(() => {
        if (currentCategory) {
            loadSections(currentCategory.slug);
        }
    }, [currentCategory]);

    const loadInitialData = async () => {
        setLoading(true);
        const result = await reviewService.getCategories();
        if (result.success && result.data && result.data.length > 0) {
            setCategories(result.data);
            const defaultCat = result.data.find(c => c.slug === 'review-phim') || result.data[0];
            setCurrentCategory(defaultCat);
        } else {
            setLoading(false);
        }
    };

    const loadSections = async (slug: string) => {
        setLoading(true);
        setSections([]);
        const result = await reviewSectionService.getSectionsByCategory(slug);
        if (result.success && result.data) {
            setSections(result.data);
        }
        setLoading(false);
    };

    const themeColor = currentCategory?.color || DEFAULT_COLOR;

    return (
        <div className="min-h-screen" style={{ backgroundColor: themeColor, overflowX: 'hidden' }}>

            {/* ── 1. HEADER ─────────────────────────────────────────────── */}
            <header className="pt-24 pb-2 px-6 text-center">
                <Link href="/" className="inline-block group">
                    <motion.div
                        initial={{ y: -20, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        className="flex flex-col items-center"
                    >
                        <h1 className="text-6xl md:text-8xl font-black tracking-[-0.08em] text-white leading-none font-archivo uppercase">
                            PheREVIEWS
                        </h1>
                        <span className="text-[10px] md:text-xs font-black uppercase tracking-[0.6em] text-white/60 mt-1 group-hover:text-white transition-colors">
                            By PhePhim
                        </span>
                    </motion.div>
                </Link>
                
                <nav className="mt-8 max-w-4xl mx-auto relative z-30">
                    <div className="flex items-center justify-center gap-6 md:gap-10 pb-1.5 border-b border-white/10">
                        {categories.map((tab) => {
                            const isSelected = currentCategory?.id === tab.id;
                            return (
                                <button 
                                    key={tab.id} 
                                    onClick={() => setCurrentCategory(tab)}
                                    className={`text-[10px] md:text-[11px] font-black uppercase tracking-widest transition-all relative pb-1.5 ${
                                        isSelected ? 'text-white' : 'text-white/40 hover:text-white/80'
                                    }`}
                                >
                                    {tab.name}
                                    {isSelected && (
                                        <motion.div 
                                            layoutId="activeTab"
                                            className="absolute bottom-0 left-0 right-0 h-0.5 bg-white" 
                                        />
                                    )}
                                </button>
                            );
                        })}
                    </div>
                </nav>
            </header>

            {/* ── 2. BACKDROP — centered, sits above the arch ─────────────── */}
            <div className="flex justify-center px-8 md:px-20 pt-10 relative z-20">
                <motion.div
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.8 }}
                    className="w-full relative overflow-hidden shadow-2xl group cursor-pointer"
                    style={{ maxWidth: '900px', aspectRatio: '21/9' }}
                >
                    <div className="absolute inset-0 bg-gradient-to-t from-black via-black/20 to-transparent z-10" />
                    
                    <div className="absolute bottom-6 left-6 right-6 md:bottom-10 md:left-10 md:right-10 z-20 space-y-2 md:space-y-4">
                        <motion.div 
                            initial={{ x: -20, opacity: 0 }}
                            animate={{ x: 0, opacity: 1 }}
                            transition={{ delay: 0.5 }}
                            className="flex items-center gap-3 md:gap-4"
                        >
                            <span className="px-2 md:px-3 py-1 bg-[#e50914] text-[8px] md:text-[10px] font-black uppercase tracking-[0.2em] text-white rounded transform -rotate-2">COVER STORY</span>
                        </motion.div>
                        <h2 className="text-3xl md:text-5xl lg:text-6xl font-black uppercase tracking-tighter leading-[0.9] text-white group-hover:tracking-tight transition-all duration-700">
                            KHÁM PHÁ THẾ GIỚI <br /> ĐIỆN ẢNH CÙNG PHEREVIEWS
                        </h2>
                    </div>

                    {/* Hero Image */}
                    <img 
                        src="https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?q=80&w=2070&auto=format&fit=crop" 
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-[2s] ease-out"
                        alt="Hero"
                    />
                </motion.div>
            </div>

            {/* ── 3. WHITE ARCH PANEL ────────────────────────────────────── */}
            <div
                className="relative bg-white text-black z-10"
                style={{
                    marginTop: '-60px',
                    marginLeft: '-10%',
                    width: '120%',
                    borderRadius: '50% 50% 0 0 / 80px 80px 0 0',
                    paddingTop: '100px',
                    paddingLeft: '10%',
                    paddingRight: '10%',
                }}
            >
                <div 
                    className="transition-colors duration-300"
                    style={{ 
                        paddingBottom: '120px', 
                        backgroundColor: loading ? 'white' : (
                            sections.length > 0 && sections[sections.length - 1].backgroundColor 
                                ? sections[sections.length - 1].backgroundColor 
                                : sections.length > 0 && sections[sections.length - 1].layoutType === 'GRID' ? '#a78bfa' : 'white'
                        )
                    }}
                >
                    {loading ? (
                        <div className="flex items-center justify-center py-40">
                            <Loader2 className="w-8 h-8 text-black/20 animate-spin" />
                        </div>
                    ) : sections.length > 0 ? (
                        <div className="flex flex-col">
                            {sections.map((section, index) => (
                                <motion.div
                                    key={section.id}
                                    initial={{ opacity: 0, y: 20 }}
                                    whileInView={{ opacity: 1, y: 0 }}
                                    viewport={{ once: true, margin: "-100px" }}
                                    transition={{ delay: index * 0.1 }}
                                    className="w-full"
                                >
                                    {section.layoutType === 'SIDEBAR_LIST' && (
                                        <SidebarListLayout 
                                            title={section.name} 
                                            posts={section.posts || []} 
                                            sectionId={section.id} 
                                            backgroundColor={section.backgroundColor}
                                        />
                                    )}
                                    {section.layoutType === 'SPOTLIGHT' && (
                                        <SpotlightLayout 
                                            title={section.name} 
                                            posts={section.posts || []} 
                                            sectionId={section.id} 
                                            backgroundColor={section.backgroundColor}
                                        />
                                    )}
                                    {section.layoutType === 'COUNTDOWN' && (
                                        <CountdownLayout 
                                            title={section.name} 
                                            posts={section.posts || []} 
                                            sectionId={section.id} 
                                            backgroundColor={section.backgroundColor}
                                        />
                                    )}
                                    {section.layoutType === 'GRID' && (
                                        <GridLayout 
                                            title={section.name} 
                                            posts={section.posts || []} 
                                            sectionId={section.id} 
                                            backgroundColor={section.backgroundColor}
                                        />
                                    )}
                                    {!['SIDEBAR_LIST', 'SPOTLIGHT', 'COUNTDOWN', 'GRID'].includes(section.layoutType) && (
                                        <SpotlightLayout 
                                            title={section.name} 
                                            posts={section.posts || []} 
                                            sectionId={section.id} 
                                            backgroundColor={section.backgroundColor}
                                        />
                                    )}
                                </motion.div>
                            ))}
                        </div>
                    ) : (
                        <div className="py-40 text-center">
                            <p className="text-gray-400 font-medium italic">Chưa có nội dung nào trong chuyên mục này.</p>
                        </div>
                    )}
                </div>

            </div>

            {/* ── 4. FOOTER WITH MATCHING ARCH & PHEPHIM CONTENT ────────── */}
            <footer 
                className="bg-black text-white relative z-20"
                style={{
                    width: '120%',
                    marginLeft: '-10%',
                    marginTop: '-80px',
                    borderRadius: '50% 50% 0 0 / 100px 100px 0 0',
                    paddingTop: '100px',
                    paddingBottom: '60px',
                    paddingLeft: '10%',
                    paddingRight: '10%',
                }}
            >
                <div className="max-w-6xl mx-auto flex flex-col sm:flex-row justify-between items-center gap-6">
                    {/* Logo & Copyright */}
                    <div className="flex items-center gap-3">
                        <img 
                            src="/logo-phephim-remake.webp" 
                            alt="PhePhim Logo" 
                            className="h-10 w-auto object-contain scale-[1.5] origin-left mr-6"
                        />
                        <span className="text-xs text-gray-500">© {new Date().getFullYear()} Một người đam mê phim ảnh</span>
                    </div>

                    {/* Links */}
                    <nav className="flex flex-wrap justify-center gap-6">
                        {[
                            { href: '/about', label: 'About' },
                            { href: '/terms', label: 'Terms' },
                            { href: '/privacy', label: 'Privacy' },
                            { href: '/dmca', label: 'DMCA' },
                            { href: '/contact', label: 'Contact' },
                        ].map((link) => (
                            <Link
                                key={link.href}
                                href={link.href}
                                className="text-xs text-gray-500 hover:text-gray-300 transition-colors font-bold uppercase tracking-widest"
                            >
                                {link.label}
                            </Link>
                        ))}
                    </nav>
                </div>
            </footer>
        </div>
    );
}

