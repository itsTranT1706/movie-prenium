'use client';

import React from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { ReviewPost } from '../api/review.service';

interface CountdownLayoutProps {
    title: string;
    posts: ReviewPost[];
    sectionId: string;
    backgroundColor?: string;
}

export const CountdownLayout: React.FC<CountdownLayoutProps> = ({ title, posts, sectionId, backgroundColor }) => {
    if (posts.length === 0) return null;

    const featured = posts[0];
    const gridPosts = posts.slice(1, 3); // 1 featured + 2 grid items
    const hasMore = posts.length > 3;


    return (
        <div className="w-full py-10 md:py-12" style={{ backgroundColor: backgroundColor || 'white' }}>
            <div className="max-w-7xl mx-auto px-6 space-y-6">
                <h2 className="text-3xl md:text-4xl font-black uppercase tracking-tighter text-black border-b-2 border-black pb-1.5">
                    {title}
                </h2>

                <div className="space-y-6">
                    {/* Featured Item (Big) */}
                    <Link href={`/reviews/${featured.slug}`} className="group block">
                        <motion.div 
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="space-y-3"
                        >
                            <div className="w-full aspect-[21/9] md:aspect-[3/1] overflow-hidden bg-zinc-100 border border-black/5 relative">
                                <img 
                                    src={featured.thumbnail || featured.backdrop || ''} 
                                    className="w-full h-full object-cover" 
                                    alt={featured.title} 
                                />
                                <div className="absolute inset-0 bg-black/5 group-hover:bg-transparent transition-colors" />
                            </div>
                            <div className="space-y-0.5">
                                <div className="text-[9px] font-black uppercase tracking-[0.2em] text-red-600">
                                    {featured.category || 'FEATURED'}
                                </div>
                                <h3 className="text-2xl md:text-3xl lg:text-4xl font-black tracking-tighter leading-[1.05] text-black group-hover:underline transition-all">
                                    {featured.title}
                                </h3>
                                <p className="text-black/80 text-xs md:text-sm font-medium leading-relaxed line-clamp-2 pt-0.5 max-w-3xl">
                                    {featured.excerpt}
                                </p>
                                <div className="flex items-center gap-3 text-[9px] font-black uppercase tracking-widest text-black/40 pt-1">
                                    <span>BY {featured.author}</span>
                                    <span>•</span>
                                    <span>{new Date(featured.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }).toUpperCase()}</span>
                                </div>
                            </div>
                        </motion.div>
                    </Link>

                    {/* Grid Items (Small) */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-6 md:gap-x-10 md:gap-y-8">
                        {gridPosts.map((post, idx) => (
                            <Link key={post.id} href={`/reviews/${post.slug}`} className="group block">
                                <motion.div 
                                    initial={{ opacity: 0, y: 20 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: idx * 0.1 }}
                                    className="space-y-2"
                                >
                                    <div className="aspect-[21/9] overflow-hidden bg-zinc-100 border border-black/5">
                                        <img 
                                            src={post.thumbnail || post.backdrop || ''} 
                                            className="w-full h-full object-cover" 
                                            alt={post.title} 
                                        />
                                    </div>
                                    <div className="space-y-0.5">
                                        <div className="text-[9px] font-black uppercase tracking-[0.2em] text-red-600">
                                            {post.category || 'NEWS'}
                                        </div>
                                        <h4 className="text-lg md:text-xl font-black tracking-tighter leading-[1.05] text-black group-hover:underline transition-all">
                                            {post.title}
                                        </h4>
                                        <p className="text-black/60 text-[11px] md:text-xs font-medium leading-relaxed line-clamp-2 pt-0.5">
                                            {post.excerpt}
                                        </p>
                                        <div className="flex items-center gap-3 text-[8px] font-black uppercase tracking-widest text-black/40 pt-1">
                                            <span>BY {post.author}</span>
                                            <span>•</span>
                                            <span>{new Date(post.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }).toUpperCase()}</span>
                                        </div>
                                    </div>
                                </motion.div>
                            </Link>
                        ))}
                    </div>
                </div>




                {hasMore && (
                    <div className="flex justify-end pt-4">
                        <Link 
                            href={`/reviews/sections/${sectionId}`} 
                            className="text-[10px] font-black uppercase tracking-[0.2em] text-black border-b-2 border-black pb-1 hover:text-red-600 hover:border-red-600 transition-all"
                        >
                            EXPLORE MORE
                        </Link>
                    </div>
                )}
            </div>
        </div>
    );
};
