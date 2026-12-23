import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ReviewPost } from '../../api/review.service';

interface SidebarListLayoutProps {
    title: string;
    posts: ReviewPost[];
    bgColor?: string;
}

export const SidebarListLayout: React.FC<SidebarListLayoutProps> = ({ 
    title, 
    posts, 
    bgColor = '#ff5c5c' 
}) => {
    if (posts.length === 0) return null;
    
    const featured = posts[0];
    const remaining = posts.slice(1, 4);

    return (
        <section className="py-24" style={{ backgroundColor: bgColor }}>
            <div className="container mx-auto px-4 max-w-6xl">
                <div className="flex flex-col lg:flex-row gap-16">
                    <div className="lg:w-2/3">
                        <h2 className="text-4xl lg:text-5xl font-black text-white uppercase tracking-tighter mb-12">
                            {title}
                        </h2>
                        <Link href={`/reviews/${featured.slug}`} className="group block">
                            <div className="relative aspect-video rounded-sm overflow-hidden shadow-2xl mb-8 group cursor-pointer">
                                <Image
                                    src={featured.thumbnail || 'https://images.unsplash.com/photo-1598899134739-24c46f58b8c0?q=80&w=2056&auto=format&fit=crop'}
                                    alt={featured.title}
                                    fill
                                    unoptimized
                                    className="object-cover transition-transform duration-700 group-hover:scale-105"
                                />
                                <div className="absolute inset-0 bg-black/20 group-hover:bg-black/10 transition-colors" />
                                <div className="absolute bottom-0 left-0 right-0 p-8 bg-gradient-to-t from-black/80 to-transparent text-white">
                                    <span className="text-xs font-black tracking-[0.2em] uppercase mb-2 block">Featured</span>
                                    <h3 className="text-3xl font-black leading-tight group-hover:underline decoration-white/30">
                                        {featured.title}
                                    </h3>
                                </div>
                            </div>
                        </Link>
                    </div>
                    <div className="lg:w-1/3 flex flex-col gap-8 pt-10">
                        <div className="h-[2px] bg-white/30 w-full mb-4 hidden lg:block" />
                        {remaining.map((item) => (
                            <Link key={item.id} href={`/reviews/${item.slug}`} className="flex gap-4 group">
                                <div className="flex-1">
                                    <span className="text-[10px] font-black tracking-widest text-white/80 uppercase block mb-1">
                                        {item.category || 'Latest'}
                                    </span>
                                    <h4 className="text-lg font-black text-white leading-tight group-hover:underline underline-offset-4 decoration-white/50">
                                        {item.title}
                                    </h4>
                                    <span className="text-[10px] font-bold text-white/60 mt-2 block uppercase">
                                        {new Date(item.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }).toUpperCase()}
                                    </span>
                                </div>
                                <div className="relative w-24 h-16 rounded-sm overflow-hidden flex-shrink-0">
                                    <Image src={item.thumbnail || ''} alt="" fill unoptimized className="object-cover" />
                                </div>
                            </Link>
                        ))}
                        <button className="mt-4 border-2 border-white text-white font-black py-3 px-8 text-sm uppercase tracking-widest hover:bg-white hover:text-black transition-all">
                            See All
                        </button>
                    </div>
                </div>
            </div>
        </section>
    );
};
