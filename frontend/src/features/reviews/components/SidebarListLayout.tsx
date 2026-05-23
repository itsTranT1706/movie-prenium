'use client';

import React from 'react';
import Link from 'next/link';
import { ReviewPost } from '../api/review.service';

interface SidebarListLayoutProps {
    title: string;
    posts: ReviewPost[];
    sectionId: string;
    backgroundColor?: string;
}

export const SidebarListLayout: React.FC<SidebarListLayoutProps> = ({ title, posts, sectionId, backgroundColor }) => {
    if (posts.length === 0) return null;

    const displayPosts = posts.slice(0, 5);
    const hasMore = posts.length > 5;
    const featured = displayPosts[0];
    const sideList = displayPosts.slice(1);


    return (
        <div className="w-full py-12 md:py-16" style={{ backgroundColor: backgroundColor || '#ff6b6b' }}>
            <div className="max-w-7xl mx-auto px-6 space-y-6">
                <h2 className="text-4xl md:text-5xl font-black uppercase tracking-tighter text-black border-b-2 border-black pb-2">
                    {title}
                </h2>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-x-8 md:gap-x-12 items-start">
                    {/* Row 1: Featured Image & Side List */}
                    <div className="lg:col-span-7 xl:col-span-8 group">
                        <Link href={`/reviews/${featured.slug}`} className="block">
                            <div className="w-full aspect-video overflow-hidden bg-zinc-100 border border-black/5">
                                <img 
                                    src={featured.thumbnail || featured.backdrop || ''} 
                                    className="w-full h-full object-cover" 
                                    alt={featured.title} 
                                />
                            </div>
                        </Link>
                    </div>

                    <div className="lg:col-span-5 xl:col-span-4 flex flex-col justify-start">
                        <div className="divide-y divide-black/10 flex flex-col">
                            {sideList.map((post, idx) => (
                                <Link 
                                    key={post.id} 
                                    href={`/reviews/${post.slug}`} 
                                    className={`group flex items-start justify-between gap-4 py-3 ${idx === 0 ? 'pt-0' : ''} ${idx === sideList.length - 1 ? 'pb-0 border-none' : ''}`}
                                >
                                    <div className="flex-1 space-y-1">
                                        <h4 className="text-lg md:text-xl font-black tracking-tight leading-tight group-hover:underline transition-all text-black line-clamp-2">
                                            {post.title}
                                        </h4>
                                        <div className="text-[9px] font-black uppercase tracking-widest text-black/60">
                                            {new Date(post.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }).toUpperCase()}
                                        </div>
                                    </div>
                                    <div className="w-16 h-16 md:w-20 md:h-20 flex-shrink-0 overflow-hidden bg-zinc-100 border border-black/5">
                                        <img 
                                            src={post.thumbnail || post.backdrop || ''} 
                                            className="w-full h-full object-cover" 
                                            alt={post.title} 
                                        />
                                    </div>
                                </Link>
                            ))}
                        </div>
                    </div>

                    {/* Row 2: Featured Text content */}
                    <div className="lg:col-span-7 xl:col-span-8 mt-4">
                        <Link href={`/reviews/${featured.slug}`} className="group block space-y-1">
                            <div className="text-[10px] font-black uppercase tracking-[0.2em] text-black mb-0.5 opacity-60">
                                {featured.category || 'NEWS'}
                            </div>
                            <h3 className="text-3xl md:text-4xl lg:text-5xl font-black tracking-tighter leading-[1.05] group-hover:underline transition-all text-black">
                                {featured.title}
                            </h3>
                            <p className="text-black/80 text-sm md:text-base font-medium line-clamp-2 pt-0.5">
                                {featured.excerpt}
                            </p>
                            <div className="flex items-center gap-3 text-[9px] font-black uppercase tracking-widest text-black/60 pt-1.5">
                                <span>BY {featured.author}</span>
                                <span>•</span>
                                <span>{new Date(featured.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }).toUpperCase()}</span>
                            </div>
                        </Link>
                    </div>
                </div>
                
                {hasMore && (
                    <div className="flex justify-end pt-2">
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
