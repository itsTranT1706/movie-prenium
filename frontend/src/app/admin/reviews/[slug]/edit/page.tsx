'use client';

import React, { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { toast } from 'sonner';
import { 
    Save, 
    Image as ImageIcon, 
    Type, 
    Video, 
    Plus, 
    X, 
    Upload, 
    ChevronLeft,
    LayoutGrid,
    GripVertical,
    Trash2,
    Layout
} from 'lucide-react';
import { motion, Reorder } from 'framer-motion';
import { reviewService, ReviewCategory } from '@/features/reviews/api/review.service';
import { reviewSectionService, ReviewSection } from '@/features/reviews/api/review-section.service';

type BlockType = 'text' | 'image' | 'video' | 'grid';

interface ContentBlock {
    id: string;
    type: BlockType;
    value: any;
}

const TAB_COLORS = {
    'review-phim': '#e50914', // Red
    'top-phim': '#004d37',    // Green
    'what-to-watch': '#0071eb' // Blue
};

function getYouTubeID(url: string) {
    if (!url) return '';
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
    const match = url.match(regExp);
    return (match && match[2].length === 11) ? match[2] : url;
}

export default function VisualReviewEditor() {
    const router = useRouter();
    const params = useParams();
    const slug = params.slug as string;
    
    const [loading, setLoading] = useState(false);
    const [categories, setCategories] = useState<ReviewCategory[]>([]);
    const [sections, setSections] = useState<ReviewSection[]>([]);
    const [selectedTab, setSelectedTab] = useState<string>('review-phim');
    const [selectedSectionId, setSelectedSectionId] = useState<string>('');
    const [reviewId, setReviewId] = useState<string>('');

    const [meta, setMeta] = useState({
        title: '',
        excerpt: '',
        backdrop: '',
        logoUrl: '',
        color: '#004d37',
        movieSlug: '',
        tmdbId: '',
        author: 'Admin PhePhim',
        isFeatured: false
    });

    const [blocks, setBlocks] = useState<ContentBlock[]>([
        { id: '1', type: 'text', value: '' }
    ]);

    useEffect(() => {
        async function init() {
            const catRes = await reviewService.getCategories();
            if (catRes.success && catRes.data) setCategories(catRes.data);

            if (slug) {
                const detailRes = await reviewService.getReviewDetail(slug);
                if (detailRes.success && detailRes.data?.post) {
                    const post = detailRes.data.post;
                    setReviewId(post.id);
                    setMeta({
                        title: post.title || '',
                        excerpt: post.excerpt || '',
                        backdrop: post.backdrop || '',
                        logoUrl: post.logoUrl || '',
                        color: post.color || '#004d37',
                        movieSlug: post.movieSlug || '',
                        tmdbId: post.tmdbId ? post.tmdbId.toString() : '',
                        author: post.authorId || 'Admin PhePhim',
                        isFeatured: post.isFeatured || false
                    });

                    // Parse content into blocks
                    if (post.content) {
                        const parsedBlocks = post.content.split('\n\n').filter(Boolean).map((str: string, index: number) => {
                            let type: BlockType = 'text';
                            let value = str;
                            if (str.startsWith('![image](')) {
                                type = 'image';
                                value = str.replace('![image](', '').replace(')', '');
                            } else if (str.startsWith('@[youtube](')) {
                                type = 'video';
                                value = str.replace('@[youtube](', '').replace(')', '');
                            }
                            return { id: `block-${index}`, type, value };
                        });
                        if (parsedBlocks.length > 0) setBlocks(parsedBlocks);
                    }

                    if (post.category && post.category !== 'Uncategorized') {
                        const matchedCat = catRes.data?.find((c: any) => c.name === post.category || c.slug === post.category);
                        if (matchedCat) setSelectedTab(matchedCat.slug);
                        else {
                            const tabSlug = Object.keys(TAB_COLORS).find(key => key.replace('-', ' ').toLowerCase() === post.category?.toLowerCase());
                            if (tabSlug) setSelectedTab(tabSlug);
                        }
                    }

                    if ((post as any).sectionId) {
                        setSelectedSectionId((post as any).sectionId);
                    }
                }
            }
        }
        init();
    }, [slug]);

    useEffect(() => {
        async function loadSections() {
            if (selectedTab) {
                const result = await reviewSectionService.getAdminSections(selectedTab);
                if (result.success && result.data) {
                    setSections(result.data);
                }
            }
        }
        loadSections();
    }, [selectedTab]);

    const addBlock = (type: BlockType) => {
        const newBlock: ContentBlock = {
            id: Math.random().toString(36).substr(2, 9),
            type,
            value: type === 'grid' ? [] : ''
        };
        setBlocks([...blocks, newBlock]);
    };

    const updateBlock = (id: string, value: any) => {
        setBlocks(blocks.map(b => b.id === id ? { ...b, value } : b));
    };

    const removeBlock = (id: string) => {
        setBlocks(blocks.filter(b => b.id !== id));
    };

    const handleImageUpload = async (file: File, callback: (url: string) => void) => {
        const uploadToast = toast.loading('Uploading...');
        try {
            const result = await reviewService.uploadImage(file, 'reviews');
            if (result.success) {
                callback(result.data!.url);
                toast.success('Uploaded!', { id: uploadToast });
            } else {
                toast.error('Upload failed', { id: uploadToast });
            }
        } catch (error) {
            toast.error('Upload failed', { id: uploadToast });
        }
    };

    const handleSubmit = async (e?: React.MouseEvent) => {
        if (e) e.preventDefault();
        
        if (!meta.title || meta.title.trim() === '') {
            toast.error('Vui lòng nhập tiêu đề bài viết (ở giữa màn hình)');
            return;
        }
        
        setLoading(true);
        try {
            const content = blocks.map(b => {
                if (b.type === 'text') return b.value;
                if (b.type === 'image') return `![image](${b.value})`;
                if (b.type === 'video') return `@[youtube](${b.value})`;
                return '';
            }).join('\n\n');

            let category = categories.find(c => c.slug === selectedTab);
            
            if (!category) {
                const categoryNames: Record<string, string> = {
                    'review-phim': 'Review Phim',
                    'top-phim': 'Top Phim',
                    'what-to-watch': 'What to Watch',
                    'news': 'Tin tức'
                };
                const newCatResult = await reviewService.createCategory({
                    name: categoryNames[selectedTab] || selectedTab,
                    layoutType: selectedTab === 'top-phim' ? 'SIDEBAR_LIST' : 'SPOTLIGHT'
                });
                
                if (newCatResult.success && newCatResult.data) {
                    category = newCatResult.data;
                    setCategories([...categories, category]);
                }
            }
            
            const payload = {
                title: meta.title,
                content: content,
                excerpt: meta.excerpt,
                backdrop: meta.backdrop,
                thumbnail: meta.backdrop,
                logoUrl: meta.logoUrl,
                color: meta.color,
                movieSlug: meta.movieSlug,
                tmdbId: meta.tmdbId ? parseInt(meta.tmdbId) : undefined,
                categoryIds: category ? [category.id] : [],
                sectionId: selectedSectionId || undefined,
                isFeatured: meta.isFeatured
            };
            
            if (reviewId) {
                const result = await reviewService.updateReview(reviewId, payload);
                if (result.success) {
                    toast.success('Cập nhật bài thành công!');
                    router.push('/admin/reviews');
                } else {
                    toast.error(result.error || 'Lỗi cập nhật bài');
                }
            } else {
                const result = await reviewService.createReview(payload);
                if (result.success) {
                    toast.success('Đăng bài thành công!');
                    router.push('/admin/reviews');
                } else {
                    toast.error(result.error || 'Lỗi đăng bài');
                }
            }
        } catch (error: any) {
            toast.error(error?.message || 'Lỗi ngoại lệ khi gọi API');
        } finally {
            setLoading(false);
        }
    };

    const themeColor = (TAB_COLORS as any)[selectedTab] || '#004d37';

    return (
        <div className="min-h-screen bg-black text-white pb-40 overflow-x-hidden">
            {/* --- TOP CONTROL BAR --- */}
            <header className="fixed top-0 left-0 right-0 h-16 bg-zinc-900/80 backdrop-blur-md border-b border-white/5 z-[100] px-6 flex items-center justify-between shadow-2xl">
                <div className="flex items-center gap-4">
                    <button onClick={() => router.back()} className="p-2 hover:bg-white/10 rounded-full transition-colors">
                        <ChevronLeft className="w-5 h-5 text-white" />
                    </button>
                    <div className="flex gap-2 bg-black/40 p-1 rounded-xl border border-white/5">
                        {Object.keys(TAB_COLORS).map(tab => (
                            <button
                                key={tab}
                                onClick={() => setSelectedTab(tab)}
                                className={`px-5 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${
                                    selectedTab === tab ? 'bg-white text-black shadow-lg scale-105' : 'text-zinc-500 hover:text-white'
                                }`}
                            >
                                {tab.replace('-', ' ')}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="flex items-center gap-4">
                    <div className="hidden md:flex items-center gap-3 px-4 py-1.5 bg-white/5 rounded-full border border-white/5">
                        <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                        <span className="text-[10px] font-black uppercase tracking-widest text-zinc-400">Draft Mode</span>
                    </div>
                    <button
                        type="button"
                        onClick={handleSubmit}
                        disabled={loading}
                        className="flex items-center gap-2 px-8 py-2.5 bg-white text-black hover:bg-zinc-200 rounded-full font-black text-[10px] uppercase tracking-[0.2em] transition-all disabled:opacity-50"
                    >
                        {loading ? 'Đang lưu...' : <><Save className="w-3.5 h-3.5" /> Xuất bản</>}
                    </button>
                </div>
            </header>

            {/* --- VISUAL BUILDER CANVAS --- */}
            <div className="mt-16" style={{ backgroundColor: themeColor }}>
                {/* ── 1. HEADER PREVIEW ── */}
                <header className="pt-24 pb-8 px-6 text-center">
                    <div className="flex flex-col items-center">
                        <h1 className="text-6xl md:text-8xl font-black tracking-[-0.08em] text-white leading-none font-archivo uppercase">
                            PheREVIEWS
                        </h1>
                        <span className="text-[10px] md:text-xs font-black uppercase tracking-[0.6em] text-white/60 mt-1">
                            By PhePhim
                        </span>
                    </div>
                    
                    <nav className="mt-8 max-w-4xl mx-auto relative">
                        <div className="flex items-center justify-center gap-6 md:gap-10 pb-3 border-b border-white/10">
                            {['Home', 'Review Phim', 'Top Phim', 'What to Watch'].map((tab) => (
                                <span key={tab} className={`text-[10px] font-black uppercase tracking-widest ${tab === 'Review Phim' ? 'text-white border-b-2 border-white pb-3' : 'text-white/40'}`}>
                                    {tab}
                                </span>
                            ))}
                        </div>
                    </nav>
                </header>

                {/* ── 2. BACKDROP PREVIEW & UPLOAD ── */}
                <div className="flex flex-col items-center px-6 relative z-10 pb-20">
                    <div className="w-full flex flex-col md:flex-row gap-6 max-w-[900px]">
                        {/* Backdrop Upload */}
                        <div className="flex-1 flex flex-col gap-3">
                            <div 
                                className="w-full relative overflow-hidden shadow-2xl bg-zinc-800 border-4 border-white/10 group"
                                style={{ aspectRatio: '16/9' }}
                            >
                                {meta.backdrop ? (
                                    <>
                                        <img src={meta.backdrop} className="w-full h-full object-cover" alt="" />
                                        <label className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center cursor-pointer transition-opacity">
                                            <Upload className="w-8 h-8 text-white" />
                                            <input type="file" className="hidden" accept="image/*" onChange={e => e.target.files?.[0] && handleImageUpload(e.target.files[0], url => setMeta(prev => ({ ...prev, backdrop: url })))} />
                                        </label>
                                    </>
                                ) : (
                                    <label className="absolute inset-0 flex flex-col items-center justify-center cursor-pointer hover:bg-white/5 transition-colors">
                                        <ImageIcon className="w-12 h-12 text-white/20 mb-3" />
                                        <span className="text-[10px] font-black uppercase tracking-widest text-white/40 text-center px-4">Tải lên Backdrop (16:9)</span>
                                        <input type="file" className="hidden" accept="image/*" onChange={e => e.target.files?.[0] && handleImageUpload(e.target.files[0], url => setMeta(prev => ({ ...prev, backdrop: url })))} />
                                    </label>
                                )}
                            </div>

                            {/* Backdrop URL Input */}
                            <div className="relative">
                                <input 
                                    type="text" 
                                    placeholder="Hoặc dán URL backdrop..."
                                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-[10px] text-white/60 focus:text-white outline-none focus:border-white/20 transition-all"
                                    value={meta.backdrop}
                                    onChange={(e) => setMeta(prev => ({ ...prev, backdrop: e.target.value }))}
                                />
                            </div>
                        </div>

                        {/* Movie Logo Upload */}
                        <div className="w-full md:w-[240px] flex flex-col gap-3">
                            <div 
                                className="w-full relative overflow-hidden shadow-2xl bg-zinc-800 border-4 border-white/10 group"
                                style={{ aspectRatio: '1/1' }}
                            >
                                {meta.logoUrl ? (
                                    <div className="absolute inset-0 flex items-center justify-center p-4">
                                        <img src={meta.logoUrl} className="max-w-full max-h-full object-contain" alt="Logo" />
                                        <label className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center cursor-pointer transition-opacity">
                                            <Upload className="w-8 h-8 text-white" />
                                            <input type="file" className="hidden" accept="image/*" onChange={e => e.target.files?.[0] && handleImageUpload(e.target.files[0], url => setMeta(prev => ({ ...prev, logoUrl: url })))} />
                                        </label>
                                        <button onClick={() => setMeta(prev => ({ ...prev, logoUrl: '' }))} className="absolute top-2 right-2 p-1 bg-red-500 rounded-full opacity-0 group-hover:opacity-100 transition-opacity">
                                            <X className="w-3 h-3 text-white" />
                                        </button>
                                    </div>
                                ) : (
                                    <label className="absolute inset-0 flex flex-col items-center justify-center cursor-pointer hover:bg-white/5 transition-colors">
                                        <ImageIcon className="w-8 h-8 text-white/20 mb-2" />
                                        <span className="text-[10px] font-black uppercase tracking-widest text-white/40 text-center px-4">Tải lên Movie Logo (PNG)</span>
                                        <input type="file" className="hidden" accept="image/*" onChange={e => e.target.files?.[0] && handleImageUpload(e.target.files[0], url => setMeta(prev => ({ ...prev, logoUrl: url })))} />
                                    </label>
                                )}
                            </div>

                            {/* Text URL Input */}
                            <div className="relative">
                                <input 
                                    type="text" 
                                    placeholder="Hoặc dán URL logo..."
                                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-[10px] text-white/60 focus:text-white outline-none focus:border-white/20 transition-all"
                                    value={meta.logoUrl}
                                    onChange={(e) => setMeta(prev => ({ ...prev, logoUrl: e.target.value }))}
                                />
                            </div>
                        </div>

                        {/* Theme Color Picker */}
                        <div className="w-full md:w-[120px] flex flex-col gap-3">
                            <div 
                                className="w-full relative overflow-hidden shadow-2xl rounded-3xl border-4 border-white/10 flex items-center justify-center transition-transform hover:scale-105"
                                style={{ aspectRatio: '1/1', backgroundColor: meta.color }}
                            >
                                <input 
                                    type="color" 
                                    className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                                    value={meta.color}
                                    onChange={(e) => setMeta(prev => ({ ...prev, color: e.target.value }))}
                                />
                                <span className="text-[10px] font-black uppercase tracking-widest text-white mix-blend-difference pointer-events-none">Màu nền</span>
                            </div>
                            <div className="relative">
                                <input 
                                    type="text" 
                                    className="w-full bg-white/5 border border-white/10 rounded-xl px-2 py-2 text-[10px] text-white/60 text-center font-mono outline-none focus:border-white/20"
                                    value={meta.color}
                                    onChange={(e) => setMeta(prev => ({ ...prev, color: e.target.value }))}
                                />
                            </div>
                        </div>
                    </div>
                </div>

                {/* ── 3. WHITE CONTENT PANEL ── */}
                <div 
                    className="relative bg-white text-black z-20 mt-[-40px]"
                    style={{
                        width: '120%',
                        marginLeft: '-10%',
                        borderRadius: '50% 50% 0 0 / 80px 80px 0 0',
                        paddingTop: '60px',
                        paddingBottom: '20px',
                    }}
                >
                    <article className="max-w-[760px] mx-auto px-6 pb-32">
                        {/* Meta Inputs */}
                        <div className="text-center space-y-3 mb-10">
                            <select 
                                className="w-full text-center bg-transparent border-none focus:ring-0 text-[10px] font-black uppercase tracking-[0.4em] mb-3 cursor-pointer outline-none appearance-none"
                                style={{ color: themeColor }}
                                value={selectedTab}
                                onChange={(e) => setSelectedTab(e.target.value)}
                            >
                                {categories.map(c => (
                                    <option key={c.id} value={c.slug} className="text-black text-center">
                                        {c.name.toUpperCase()}
                                    </option>
                                ))}
                                {categories.length === 0 && Object.keys(TAB_COLORS).map(tab => (
                                    <option key={tab} value={tab} className="text-black text-center">
                                        {tab.replace('-', ' ').toUpperCase()}
                                    </option>
                                ))}
                            </select>

                            <textarea 
                                placeholder="NHẬP TIÊU ĐỀ BÀI VIẾT..."
                                className="w-full text-center bg-transparent border-none focus:ring-0 text-4xl md:text-5xl font-black tracking-tight leading-[1.1] font-archivo uppercase text-neutral-900 resize-none h-auto"
                                rows={2}
                                value={meta.title}
                                onChange={(e) => setMeta({...meta, title: e.target.value})}
                            />

                            <div className="flex items-center justify-center gap-4 py-2">
                               <div className="flex items-center gap-2 px-3 py-1 bg-zinc-100 rounded-full border border-zinc-200">
                                   <Layout className="w-3 h-3 text-zinc-400" />
                                   <select
                                       className="bg-transparent border-none focus:ring-0 text-[10px] font-black uppercase tracking-widest text-zinc-600 outline-none appearance-none cursor-pointer"
                                       value={selectedSectionId}
                                       onChange={(e) => setSelectedSectionId(e.target.value)}
                                   >
                                       {sections.length > 0 ? (
                                           <>
                                               <option value="">Chọn Section Layout</option>
                                               {sections.map(s => (
                                                   <option key={s.id} value={s.id}>{s.name.toUpperCase()}</option>
                                               ))}
                                           </>
                                       ) : (
                                           <option value="">Chưa có Section (Tạo trong Admin)</option>
                                       )}
                                   </select>
                               </div>
                            </div>

                            <textarea 
                                placeholder="Nhập mô tả ngắn (Excerpt)..."
                                className="w-full text-center bg-transparent border-none focus:ring-0 text-base md:text-lg text-neutral-500 font-medium leading-relaxed resize-none"
                                rows={2}
                                value={meta.excerpt}
                                onChange={(e) => setMeta({...meta, excerpt: e.target.value})}
                            />
                        </div>

                        {/* Editor Blocks */}
                        <div className="space-y-8">
                            <Reorder.Group axis="y" values={blocks} onReorder={setBlocks} className="space-y-6">
                                {blocks.map((block) => (
                                    <Reorder.Item key={block.id} value={block}>
                                        <div className="group relative bg-zinc-50 rounded-2xl p-4 border border-transparent hover:border-zinc-200 transition-all">
                                            <div className="absolute -left-10 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity cursor-grab">
                                                <GripVertical className="w-5 h-5 text-zinc-400" />
                                            </div>
                                            
                                            {block.type === 'text' && (
                                                <textarea 
                                                    className="w-full bg-transparent border-none focus:ring-0 text-lg leading-relaxed text-neutral-800 placeholder:text-zinc-300 resize-none"
                                                    placeholder="Bắt đầu viết nội dung..."
                                                    rows={4}
                                                    value={block.value}
                                                    onChange={(e) => updateBlock(block.id, e.target.value)}
                                                />
                                            )}

                                            {block.type === 'image' && (
                                                <div className="flex flex-col gap-3">
                                                    <div className="aspect-[3/2] bg-zinc-100 overflow-hidden relative group/img border border-zinc-200/50 shadow-sm">
                                                        {block.value ? (
                                                            <>
                                                                <img src={block.value} className="w-full h-full object-cover" alt="" />
                                                                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover/img:opacity-100 flex items-center justify-center transition-all duration-300 backdrop-blur-[2px]">
                                                                    <label className="p-3 bg-white/20 backdrop-blur-xl rounded-full cursor-pointer hover:bg-white/40 transition-colors border border-white/20">
                                                                        <Upload className="w-5 h-5 text-white" />
                                                                        <input type="file" className="hidden" onChange={e => e.target.files?.[0] && handleImageUpload(e.target.files[0], url => updateBlock(block.id, url))} />
                                                                    </label>
                                                                </div>
                                                            </>
                                                        ) : (
                                                            <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center">
                                                                <label className="flex flex-col items-center justify-center cursor-pointer group/upload">
                                                                    <div className="w-12 h-12 rounded-full bg-zinc-200 flex items-center justify-center mb-3 group-hover/upload:bg-zinc-300 transition-all duration-300 scale-95 group-hover/upload:scale-100">
                                                                        <Upload className="w-5 h-5 text-zinc-500" />
                                                                    </div>
                                                                    <span className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-400 group-hover/upload:text-zinc-600 transition-colors">Tải ảnh lên</span>
                                                                    <input type="file" className="hidden" onChange={e => e.target.files?.[0] && handleImageUpload(e.target.files[0], url => updateBlock(block.id, url))} />
                                                                </label>
                                                            </div>
                                                        )}
                                                    </div>
                                                    <div className="relative">
                                                        <input 
                                                            type="text" 
                                                            placeholder="Hoặc dán URL ảnh tại đây..."
                                                            className="w-full bg-zinc-100 border border-zinc-200/50 rounded-xl px-4 py-2.5 text-[10px] font-bold uppercase tracking-widest text-zinc-500 focus:text-black outline-none focus:border-zinc-400 transition-all placeholder:text-zinc-300"
                                                            value={block.value || ''}
                                                            onChange={(e) => updateBlock(block.id, e.target.value)}
                                                        />
                                                    </div>
                                                </div>
                                            )}

                                            {block.type === 'video' && (
                                                <div className="flex flex-col gap-3">
                                                    <div className="aspect-video bg-zinc-100 overflow-hidden relative group/vid border border-zinc-200/50 shadow-sm">
                                                        {block.value ? (
                                                            <iframe
                                                                className="w-full h-full"
                                                                src={`https://www.youtube.com/embed/${getYouTubeID(block.value)}`}
                                                                title="YouTube video player"
                                                                frameBorder="0"
                                                                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                                                allowFullScreen
                                                            ></iframe>
                                                        ) : (
                                                            <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center">
                                                                <Video className="w-12 h-12 text-zinc-200 mb-3" />
                                                                <span className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-400">Chưa có video YouTube</span>
                                                            </div>
                                                        )}
                                                    </div>
                                                    <div className="relative">
                                                        <input 
                                                            type="text" 
                                                            placeholder="Dán link YouTube tại đây (ví dụ: https://www.youtube.com/watch?v=...)"
                                                            className="w-full bg-zinc-100 border border-zinc-200/50 rounded-xl px-4 py-2.5 text-[10px] font-bold uppercase tracking-widest text-zinc-500 focus:text-black outline-none focus:border-zinc-400 transition-all placeholder:text-zinc-300"
                                                            value={block.value || ''}
                                                            onChange={(e) => updateBlock(block.id, e.target.value)}
                                                        />
                                                    </div>
                                                </div>
                                            )}

                                            <button 
                                                onClick={() => removeBlock(block.id)}
                                                className="absolute -right-10 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 p-2 text-red-500 hover:bg-red-50 rounded-full transition-all"
                                            >
                                                <Trash2 className="w-5 h-5" />
                                            </button>
                                        </div>
                                    </Reorder.Item>
                                ))}
                            </Reorder.Group>

                            <div className="flex justify-center items-center gap-12 py-10 border-t border-zinc-100">
                                <button onClick={() => addBlock('text')} className="flex items-center gap-3 group transition-all">
                                    <span className="text-xl font-light text-zinc-300 group-hover:text-black transition-colors font-serif">T</span>
                                    <span className="text-[10px] font-black uppercase tracking-[0.3em] text-zinc-400 group-hover:text-black transition-colors">TEXT</span>
                                </button>
                                <button onClick={() => addBlock('image')} className="flex items-center gap-3 group transition-all">
                                    <ImageIcon className="w-4 h-4 text-zinc-300 group-hover:text-black transition-colors" />
                                    <span className="text-[10px] font-black uppercase tracking-[0.3em] text-zinc-400 group-hover:text-black transition-colors">IMAGE</span>
                                </button>
                                <button onClick={() => addBlock('video')} className="flex items-center gap-3 group transition-all">
                                    <Video className="w-4 h-4 text-zinc-300 group-hover:text-black transition-colors" />
                                    <span className="text-[10px] font-black uppercase tracking-[0.3em] text-zinc-400 group-hover:text-black transition-colors">YOUTUBE</span>
                                </button>
                            </div>
                        </div>
                    </article>
                </div>
            </div>
        </div>
    );
}
