'use client';

import React from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { ReviewPost } from '../api/review.service';

interface SpotlightLayoutProps {
    title: string;
    posts: ReviewPost[];
    sectionId: string;
    backgroundColor?: string;
}

export const SpotlightLayout: React.FC<SpotlightLayoutProps> = ({ title, posts, sectionId, backgroundColor }) => {
    if (posts.length === 0) return null;

    const displayPosts = posts.slice(0, 3);
    const hasMore = posts.length > 3;

    return (
        <div className="w-full py-16 md:py-24" style={{ backgroundColor: backgroundColor || 'white' }}>
            <div className="max-w-7xl mx-auto px-6 space-y-12">
                <div className="flex items-center justify-between">
                    <h2 className="text-4xl md:text-5xl font-black uppercase tracking-tighter text-black">{title}</h2>
                </div>

                {/* Grid Posts */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8 md:gap-12">
                    {displayPosts.map((post, idx) => (
                        <Link key={post.id} href={`/reviews/${post.slug}`} className="group block">
                            <motion.div 
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: idx * 0.1 }}
                                className="space-y-4"
                            >
                                <div className="aspect-video overflow-hidden bg-zinc-100 shadow-sm border border-black/5">
                                    <img 
                                        src={post.thumbnail || post.backdrop || ''} 
                                        className="w-full h-full object-cover transition-transform duration-700" 
                                        alt={post.title} 
                                    />
                                </div>
                                <div className="space-y-1">
                                    <div className="text-[10px] font-black uppercase tracking-[0.2em] text-[#e50914] mb-1">
                                        {post.category || 'NEWS'}
                                    </div>
                                    <h3 className="text-2xl md:text-3xl font-black tracking-tighter leading-[1.05] text-black group-hover:text-[#e50914] transition-colors">
                                        {post.title}
                                    </h3>
                                    <p className="text-black/60 text-sm font-medium leading-relaxed line-clamp-2 pt-1">
                                        {post.excerpt}
                                    </p>
                                    <div className="flex items-center gap-3 text-[9px] font-black uppercase tracking-widest text-black/40 pt-2">
                                        <span>BY {post.author}</span>
                                        <span>•</span>
                                        <span>{new Date(post.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }).toUpperCase()}</span>
                                    </div>
                                </div>
                            </motion.div>
                        </Link>
                    ))}
                </div>

                {hasMore && (
                    <div className="flex justify-end pt-4">
                        <Link 
                            href={`/reviews/sections/${sectionId}`} 
                            className="text-[10px] font-black uppercase tracking-[0.2em] text-black border-b-2 border-black pb-1 hover:text-[#e50914] hover:border-[#e50914] transition-all"
                        >
                            EXPLORE MORE
                        </Link>
                    </div>
                )}
            </div>
        </div>
    );
};
