import React from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { reviewSectionService } from '@/features/reviews/api/review-section.service';

interface SectionPageProps {
    params: Promise<{
        id: string;
    }>;
}

export default async function SectionPage({ params }: SectionPageProps) {
    const { id } = await params;
    let sectionData = null;
    let posts: any[] = [];

    try {
        const response = await reviewSectionService.getSectionById(id);
        if (response.success && response.data) {
            sectionData = response.data;
            posts = response.data.posts || [];
        }
    } catch (error) {
        console.error('Failed to load section:', error);
    }

    if (!sectionData) {
        return (
            <div className="min-h-screen bg-white flex flex-col items-center justify-center p-6 text-center">
                <h2 className="text-4xl font-black uppercase tracking-tighter mb-4">KHÔNG TÌM THẤY CHUYÊN ĐỀ</h2>
                <p className="text-zinc-500 mb-8 max-w-md">Có vẻ như chuyên đề này không tồn tại hoặc đã bị gỡ bỏ.</p>
                <Link href="/reviews" className="px-8 py-3 bg-black text-white text-xs font-black uppercase tracking-widest hover:bg-zinc-800 transition-colors">
                    QUAY LẠI TRANG REVIEW
                </Link>
            </div>
        );
    }
    return (
        <div className="min-h-screen bg-[#0f0f0f] text-white selection:bg-[#e50914] selection:text-white pt-24">
            <main className="max-w-[1400px] mx-auto px-6 py-16">
                {/* Hero Title Section */}
                <div className="text-center mb-24 space-y-4 relative">
                    <div className="flex flex-col items-center">
                        <span className="text-sm md:text-base font-black uppercase tracking-[0.6em] text-[#e50914] mb-4">PHEREVIEWS</span>
                        <h1 className="text-6xl md:text-9xl font-black uppercase tracking-tighter text-white font-archivo leading-none">
                            {sectionData.name}
                        </h1>
                        <div className="w-24 h-1 bg-[#e50914] mt-12 opacity-50" />
                    </div>
                </div>

                <div className="mb-12">
                    <Link href="/reviews" className="inline-flex items-center gap-2 text-white/40 hover:text-white transition-colors group">
                        <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
                        <span className="text-[10px] font-black uppercase tracking-widest">Trở lại</span>
                    </Link>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-12 gap-y-16">
                    {posts.map((post) => (
                        <Link key={post.id} href={`/reviews/${post.slug}`} className="group block p-6 -m-6 transition-colors hover:bg-white/[0.03] border-b border-white/10">
                            <div className="flex justify-between gap-4 h-full">
                                <div className="flex-1 space-y-3">
                                    <span className="block text-[10px] font-black uppercase tracking-[0.2em] text-[#e50914]">
                                        {post.categories?.[0]?.name || post.category || 'NEWS'}
                                    </span>
                                    <h4 className="text-lg md:text-xl font-black tracking-tight leading-tight group-hover:text-white transition-colors text-white/90">
                                        {post.title}
                                    </h4>
                                    <div className="flex items-center gap-3 text-[10px] font-black uppercase tracking-widest text-white/40">
                                        <span>{new Date(post.createdAt).toLocaleDateString('vi-VN')}</span>
                                    </div>
                                </div>
                                
                                <div className="w-24 h-24 md:w-32 md:h-32 flex-shrink-0 bg-zinc-900 overflow-hidden shadow-lg border border-white/5">
                                    <img 
                                        src={post.thumbnail || post.backdrop || ''} 
                                        className="w-full h-full object-cover" 
                                        alt={post.title} 
                                    />
                                </div>
                            </div>
                        </Link>
                    ))}
                </div>
            </main>
        </div>
    );
}
