import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ChevronRight } from 'lucide-react';
import { ReviewPost } from '../../api/review.service';

interface SpotlightLayoutProps {
    title: string;
    posts: ReviewPost[];
}

export const SpotlightLayout: React.FC<SpotlightLayoutProps> = ({ title, posts }) => {
    return (
        <section className="py-20">
            <div className="container mx-auto px-4 max-w-6xl">
                <div className="flex items-center justify-between mb-12">
                    <h2 className="text-3xl font-black tracking-tight uppercase">{title}</h2>
                    <Link href="#" className="text-xs font-black uppercase tracking-widest hover:text-red-600 flex items-center gap-1 group">
                        Explore More <ChevronRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                    </Link>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
                    {posts.map((article) => (
                        <Link key={article.id} href={`/reviews/${article.slug}`} className="group flex flex-col gap-4">
                            <div className="relative aspect-video rounded-sm overflow-hidden bg-gray-100">
                                <Image
                                    src={article.thumbnail || 'https://images.unsplash.com/photo-1536440136628-849c177e76a1?q=80&w=1925&auto=format&fit=crop'}
                                    alt={article.title}
                                    fill
                                    unoptimized
                                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                                />
                            </div>
                            <div className="flex flex-col gap-2">
                                <span className="text-[10px] font-black tracking-widest text-red-600 uppercase">
                                    {article.category || 'News'}
                                </span>
                                <h3 className="text-xl font-black leading-tight group-hover:text-red-600 transition-colors">
                                    {article.title}
                                </h3>
                                <p className="text-sm text-gray-600 line-clamp-3 leading-relaxed">
                                    {article.excerpt}
                                </p>
                                <div className="flex items-center gap-2 mt-2 text-[10px] font-bold text-gray-400 uppercase tracking-tighter">
                                    <span>BY {article.author}</span>
                                    <span>•</span>
                                    <span>{new Date(article.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }).toUpperCase()}</span>
                                </div>
                            </div>
                        </Link>
                    ))}
                </div>
            </div>
        </section>
    );
};
