'use client';

import React from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { ReviewPost } from '../api/review.service';

interface GridLayoutProps {
    title: string;
    posts: ReviewPost[];
    sectionId: string;
    backgroundColor?: string;
}

export const GridLayout: React.FC<GridLayoutProps> = ({ title, posts, sectionId, backgroundColor }) => {
    if (posts.length === 0) return null;

    const displayPosts = posts.slice(0, 3); // Based on reference image (3 items)
    const hasMore = posts.length > 3;

    return (
        <div className="w-full py-12 md:py-20" style={{ backgroundColor: backgroundColor || '#a78bfa' }}>
            <div className="max-w-7xl mx-auto px-6 space-y-12">
                <h2 className="text-4xl md:text-5xl font-black uppercase tracking-tighter text-black">
                    {title}
                </h2>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-10 md:gap-16">
                    {displayPosts.map((post, idx) => (
                        <Link key={post.id} href={`/reviews/${post.slug}`} className="group block">
                            <motion.div 
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: idx * 0.1 }}
                                className="space-y-4"
                            >
                                <div className="aspect-video overflow-hidden bg-black/5">
                                    <img 
                                        src={post.thumbnail || post.backdrop || ''} 
                                        className="w-full h-full object-cover" 
                                        alt={post.title} 
                                    />
                                </div>
                                <div className="space-y-2">
                                    <div className="text-[10px] font-black uppercase tracking-[0.2em] text-black opacity-80">
                                        {post.category || 'NEWS'}
                                    </div>
                                    <h4 className="text-2xl md:text-3xl font-black tracking-tighter leading-[1.05] text-black group-hover:underline transition-all">
                                        {post.title}
                                    </h4>
                                    <p className="text-black/70 text-xs md:text-sm font-medium leading-relaxed line-clamp-3 pt-1">
                                        {post.excerpt}
                                    </p>
                                    <div className="flex items-center gap-2 text-[8px] font-black uppercase tracking-widest text-black/50 pt-2">
                                        <span>BY {post.author?.toUpperCase() || 'UNKNOWN'}</span>
                                        <span>•</span>
                                        <span>{post.createdAt ? new Date(post.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }).toUpperCase() : 'N/A'}</span>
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
                            className="text-[10px] font-black uppercase tracking-[0.2em] text-black border-b-2 border-black pb-1 hover:opacity-70 transition-all"
                        >
                            EXPLORE MORE
                        </Link>
                    </div>
                )}
            </div>
        </div>


    );
};
