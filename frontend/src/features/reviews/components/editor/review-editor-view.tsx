'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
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
import { BlockType, ContentBlock, TAB_COLORS, getYouTubeID } from './review-editor.shared';
import { cn } from '@/shared/lib/utils';
import { StatusDot, adminButton } from '@/features/admin/components/admin-ui';

const TAB_LABELS: Record<string, string> = {
    'review-phim': 'Review phim',
    'top-phim': 'Top phim',
    'what-to-watch': 'What to watch',
};

/** Add-block buttons sit on the light article preview, so they use its neutral greys. */
const addBlockButton =
    'inline-flex items-center gap-2 h-9 px-3 rounded-lg text-sm text-zinc-500 hover:text-black hover:bg-zinc-100 transition-colors duration-150';

export interface ReviewEditorMeta {
    title: string;
    excerpt: string;
    backdrop: string;
    logoUrl: string;
    color: string;
    movieSlug: string;
    tmdbId: string;
    author: string;
    isFeatured: boolean;
}

interface ReviewEditorViewProps {
    meta: ReviewEditorMeta;
    setMeta: React.Dispatch<React.SetStateAction<ReviewEditorMeta>>;
    blocks: ContentBlock[];
    setBlocks: React.Dispatch<React.SetStateAction<ContentBlock[]>>;
    categories: ReviewCategory[];
    sections: ReviewSection[];
    selectedTab: string;
    setSelectedTab: React.Dispatch<React.SetStateAction<string>>;
    selectedSectionId: string;
    setSelectedSectionId: React.Dispatch<React.SetStateAction<string>>;
    loading: boolean;
    handleSubmit: (e?: React.MouseEvent) => void | Promise<void>;
}

/** Visual block editor shared by the admin "new review" and "edit review" pages. */
export function ReviewEditorView({
    meta,
    setMeta,
    blocks,
    setBlocks,
    categories,
    sections,
    selectedTab,
    setSelectedTab,
    selectedSectionId,
    setSelectedSectionId,
    loading,
    handleSubmit,
}: ReviewEditorViewProps) {
    const router = useRouter();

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
        const uploadToast = toast.loading('Đang tải ảnh lên');
        try {
            const result = await reviewService.uploadImage(file, 'reviews');
            if (result.success) {
                callback(result.data!.url);
                toast.success('Đã tải ảnh lên', { id: uploadToast });
            } else {
                toast.error('Tải ảnh lên thất bại', { id: uploadToast });
            }
        } catch (error) {
            toast.error('Tải ảnh lên thất bại', { id: uploadToast });
        }
    };

    const themeColor = (TAB_COLORS as any)[selectedTab] || '#004d37';

    return (
        <div className="-mx-6 lg:-mx-8 -mt-8 pb-16">
            {/* --- TOP CONTROL BAR --- */}
            <header className="sticky top-0 z-30 h-14 px-6 lg:px-8 bg-admin-page border-b border-admin-line flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                    <button onClick={() => router.back()} className={adminButton.icon} aria-label="Quay lại">
                        <ChevronLeft className="w-[18px] h-[18px]" strokeWidth={1.5} />
                    </button>
                    <div className="flex gap-1 p-1 rounded-lg bg-admin-card border border-admin-line overflow-x-auto no-scrollbar" role="tablist">
                        {Object.keys(TAB_COLORS).map(tab => {
                            const isActive = selectedTab === tab;
                            return (
                                <button
                                    key={tab}
                                    role="tab"
                                    aria-selected={isActive}
                                    onClick={() => setSelectedTab(tab)}
                                    className={cn(
                                        'h-7 px-3 rounded-md text-sm whitespace-nowrap transition-colors duration-150 ease-admin',
                                        isActive ? 'bg-admin-raised text-admin-text' : 'text-admin-muted hover:text-admin-secondary'
                                    )}
                                >
                                    {TAB_LABELS[tab] || tab.replace('-', ' ')}
                                </button>
                            );
                        })}
                    </div>
                </div>

                <div className="flex items-center gap-4 shrink-0">
                    <span className="hidden md:inline-flex items-center gap-2 text-sm text-admin-muted">
                        <StatusDot tone="neutral" />
                        Bản nháp
                    </span>
                    <button
                        type="button"
                        onClick={handleSubmit}
                        disabled={loading}
                        className={adminButton.primary}
                    >
                        {loading ? 'Đang lưu' : <><Save className="w-4 h-4" strokeWidth={1.5} /> Xuất bản</>}
                    </button>
                </div>
            </header>

            <p className="px-6 lg:px-8 pt-6 pb-3 text-sm text-admin-muted">
                Xem trước bài viết như trên PheREVIEWS. Bấm vào ảnh, tiêu đề và nội dung để sửa trực tiếp.
            </p>

            {/* --- VISUAL BUILDER CANVAS --- */}
            <div className="mx-6 lg:mx-8 rounded-2xl border border-admin-line overflow-hidden" style={{ backgroundColor: themeColor }}>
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
                                className="w-full relative overflow-hidden bg-zinc-800 border-4 border-white/10 group"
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
                                        <span className="text-sm text-white/60 text-center px-4">Tải backdrop lên (16:9)</span>
                                        <input type="file" className="hidden" accept="image/*" onChange={e => e.target.files?.[0] && handleImageUpload(e.target.files[0], url => setMeta(prev => ({ ...prev, backdrop: url })))} />
                                    </label>
                                )}
                            </div>

                            {/* Backdrop URL Input */}
                            <div className="relative">
                                <input 
                                    type="text" 
                                    placeholder="Hoặc dán URL backdrop"
                                    className="w-full h-9 bg-black/30 border border-white/10 rounded-lg px-3 text-sm text-white/80 placeholder:text-white/40 focus:text-white outline-none focus:border-white/30 transition-colors"
                                    value={meta.backdrop}
                                    onChange={(e) => setMeta(prev => ({ ...prev, backdrop: e.target.value }))}
                                />
                            </div>
                        </div>

                        {/* Movie Logo Upload */}
                        <div className="w-full md:w-[240px] flex flex-col gap-3">
                            <div 
                                className="w-full relative overflow-hidden bg-zinc-800 border-4 border-white/10 group"
                                style={{ aspectRatio: '1/1' }}
                            >
                                {meta.logoUrl ? (
                                    <div className="absolute inset-0 flex items-center justify-center p-4">
                                        <img src={meta.logoUrl} className="max-w-full max-h-full object-contain" alt="Logo" />
                                        <label className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center cursor-pointer transition-opacity">
                                            <Upload className="w-8 h-8 text-white" />
                                            <input type="file" className="hidden" accept="image/*" onChange={e => e.target.files?.[0] && handleImageUpload(e.target.files[0], url => setMeta(prev => ({ ...prev, logoUrl: url })))} />
                                        </label>
                                        <button onClick={() => setMeta(prev => ({ ...prev, logoUrl: '' }))} aria-label="Bỏ logo" className="absolute top-2 right-2 p-1 bg-black/70 rounded-full opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity">
                                            <X className="w-3 h-3 text-white" />
                                        </button>
                                    </div>
                                ) : (
                                    <label className="absolute inset-0 flex flex-col items-center justify-center cursor-pointer hover:bg-white/5 transition-colors">
                                        <ImageIcon className="w-8 h-8 text-white/20 mb-2" />
                                        <span className="text-sm text-white/60 text-center px-4">Tải logo phim lên (PNG)</span>
                                        <input type="file" className="hidden" accept="image/*" onChange={e => e.target.files?.[0] && handleImageUpload(e.target.files[0], url => setMeta(prev => ({ ...prev, logoUrl: url })))} />
                                    </label>
                                )}
                            </div>
                            
                            {/* Text URL Input */}
                            <div className="relative">
                                <input 
                                    type="text" 
                                    placeholder="Hoặc dán URL logo"
                                    className="w-full h-9 bg-black/30 border border-white/10 rounded-lg px-3 text-sm text-white/80 placeholder:text-white/40 focus:text-white outline-none focus:border-white/30 transition-colors"
                                    value={meta.logoUrl}
                                    onChange={(e) => setMeta(prev => ({ ...prev, logoUrl: e.target.value }))}
                                />
                            </div>
                        </div>

                        {/* Theme Color Picker */}
                        <div className="w-full md:w-[120px] flex flex-col gap-3">
                            <div 
                                className="w-full relative overflow-hidden rounded-2xl border-4 border-white/10 flex items-center justify-center"
                                style={{ aspectRatio: '1/1', backgroundColor: meta.color }}
                            >
                                <input 
                                    type="color" 
                                    className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                                    value={meta.color}
                                    onChange={(e) => setMeta(prev => ({ ...prev, color: e.target.value }))}
                                />
                                <span className="text-sm text-white mix-blend-difference pointer-events-none">Màu nền</span>
                            </div>
                            <div className="relative">
                                <input 
                                    type="text" 
                                    className="w-full h-9 bg-black/30 border border-white/10 rounded-lg px-2 text-xs text-white/80 text-center font-admin-mono outline-none focus:border-white/30"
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
                                placeholder="Tiêu đề bài viết"
                                className="w-full text-center bg-transparent border-none focus:ring-0 text-4xl md:text-5xl font-black tracking-tight leading-[1.1] font-archivo uppercase text-neutral-900 resize-none h-auto"
                                rows={2}
                                value={meta.title}
                                onChange={(e) => setMeta({...meta, title: e.target.value})}
                            />

                            <div className="flex items-center justify-center gap-4 py-2">
                               <div className="flex items-center gap-2 px-3 py-1 bg-zinc-100 rounded-full border border-zinc-200">
                                   <Layout className="w-3 h-3 text-zinc-400" />
                                   <select
                                       className="bg-transparent border-none focus:ring-0 text-xs text-zinc-600 outline-none appearance-none cursor-pointer"
                                       value={selectedSectionId}
                                       onChange={(e) => setSelectedSectionId(e.target.value)}
                                   >
                                       {sections.length > 0 ? (
                                           <>
                                               <option value="">Chọn section</option>
                                               {sections.map(s => (
                                                   <option key={s.id} value={s.id}>{s.name}</option>
                                               ))}
                                           </>
                                       ) : (
                                           <option value="">Chưa có section, tạo ở trang Biên tập nội dung</option>
                                       )}
                                   </select>
                               </div>
                            </div>

                            <textarea 
                                placeholder="Mô tả ngắn"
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
                                        <div className="group relative bg-zinc-50 rounded-2xl p-4 border border-transparent hover:border-zinc-200 transition-colors duration-150">
                                            <div className="absolute -left-10 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity cursor-grab">
                                                <GripVertical className="w-5 h-5 text-zinc-400" />
                                            </div>
                                            
                                            {block.type === 'text' && (
                                                <textarea 
                                                    className="w-full bg-transparent border-none focus:ring-0 text-lg leading-relaxed text-neutral-800 placeholder:text-zinc-300 resize-none"
                                                    placeholder="Viết nội dung"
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
                                                                <div className="absolute inset-0 bg-black/50 opacity-0 group-hover/img:opacity-100 flex items-center justify-center transition-opacity duration-150">
                                                                    <label className="p-3 bg-black/50 rounded-full cursor-pointer hover:bg-black/70 transition-colors border border-white/20">
                                                                        <Upload className="w-5 h-5 text-white" />
                                                                        <input type="file" className="hidden" onChange={e => e.target.files?.[0] && handleImageUpload(e.target.files[0], url => updateBlock(block.id, url))} />
                                                                    </label>
                                                                </div>
                                                            </>
                                                        ) : (
                                                            <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center">
                                                                <label className="flex flex-col items-center justify-center cursor-pointer group/upload">
                                                                    <div className="w-12 h-12 rounded-full bg-zinc-200 flex items-center justify-center mb-3 group-hover/upload:bg-zinc-300 transition-colors duration-150">
                                                                        <Upload className="w-5 h-5 text-zinc-500" />
                                                                    </div>
                                                                    <span className="text-sm text-zinc-500 group-hover/upload:text-zinc-700 transition-colors">Tải ảnh lên</span>
                                                                    <input type="file" className="hidden" onChange={e => e.target.files?.[0] && handleImageUpload(e.target.files[0], url => updateBlock(block.id, url))} />
                                                                </label>
                                                            </div>
                                                        )}
                                                    </div>
                                                    <div className="relative">
                                                        <input 
                                                            type="text" 
                                                            placeholder="Hoặc dán URL ảnh"
                                                            className="w-full h-9 bg-zinc-100 border border-zinc-200 rounded-lg px-3 text-sm text-zinc-700 focus:text-black outline-none focus:border-zinc-400 transition-colors placeholder:text-zinc-400"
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
                                                                <span className="text-sm text-zinc-500">Chưa có video YouTube</span>
                                                            </div>
                                                        )}
                                                    </div>
                                                    <div className="relative">
                                                        <input 
                                                            type="text" 
                                                            placeholder="Link YouTube, ví dụ https://www.youtube.com/watch?v=…"
                                                            className="w-full h-9 bg-zinc-100 border border-zinc-200 rounded-lg px-3 text-sm text-zinc-700 focus:text-black outline-none focus:border-zinc-400 transition-colors placeholder:text-zinc-400"
                                                            value={block.value || ''}
                                                            onChange={(e) => updateBlock(block.id, e.target.value)}
                                                        />
                                                    </div>
                                                </div>
                                            )}

                                            <button 
                                                onClick={() => removeBlock(block.id)}
                                                aria-label="Xóa khối"
                                                className="absolute -right-10 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 p-2 text-red-500 hover:bg-red-50 rounded-full transition-opacity duration-150"
                                            >
                                                <Trash2 className="w-5 h-5" />
                                            </button>
                                        </div>
                                    </Reorder.Item>
                                ))}
                            </Reorder.Group>

                            <div className="flex justify-center items-center gap-2 py-8 border-t border-zinc-100">
                                <span className="mr-2 text-sm text-zinc-400">Thêm khối</span>
                                <button onClick={() => addBlock('text')} className={addBlockButton}>
                                    <Type className="w-4 h-4" strokeWidth={1.5} />
                                    Văn bản
                                </button>
                                <button onClick={() => addBlock('image')} className={addBlockButton}>
                                    <ImageIcon className="w-4 h-4" strokeWidth={1.5} />
                                    Ảnh
                                </button>
                                <button onClick={() => addBlock('video')} className={addBlockButton}>
                                    <Video className="w-4 h-4" strokeWidth={1.5} />
                                    YouTube
                                </button>
                            </div>
                        </div>
                    </article>
                </div>
            </div>
        </div>
    );
}
