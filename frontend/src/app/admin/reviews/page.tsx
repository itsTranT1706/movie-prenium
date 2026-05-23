'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Plus, Search, FileEdit, Trash2, ExternalLink, MessageSquare, Eye, Layout, GripVertical, Settings2, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { reviewService } from '@/features/reviews/api/review.service';
import { reviewSectionService, ReviewSection } from '@/features/reviews/api/review-section.service';
import { SectionList } from '@/features/reviews/components/admin/SectionList';

export default function AdminReviewsListPage() {
    const [categories, setCategories] = useState<any[]>([]);
    const [activeTab, setActiveTab] = useState<string>('');
    const [sections, setSections] = useState<ReviewSection[]>([]);
    const [loading, setLoading] = useState(true);
    const [isCreatingSection, setIsCreatingSection] = useState(false);
    const [newSectionName, setNewSectionName] = useState('');
    const [newSectionLayout, setNewSectionLayout] = useState('SPOTLIGHT');
    const [newSectionColor, setNewSectionColor] = useState('');

    useEffect(() => {
        loadCategories();
    }, []);

    useEffect(() => {
        if (activeTab) {
            loadSections(activeTab);
        }
    }, [activeTab]);

    const loadCategories = async () => {
        const result = await reviewService.getCategories();
        if (result.success && result.data) {
            setCategories(result.data);
            if (result.data.length > 0 && !activeTab) {
                setActiveTab(result.data[0].slug);
            }
        }
    };

    const loadSections = async (categorySlug: string) => {
        setLoading(true);
        const result = await reviewSectionService.getAdminSections(categorySlug);
        if (result.success && result.data) {
            setSections(result.data);
        }
        setLoading(false);
    };

    const handleCreateSection = async () => {
        if (!newSectionName.trim()) return;
        
        const result = await reviewSectionService.createSection({
            name: newSectionName,
            categorySlug: activeTab,
            layoutType: newSectionLayout,
            backgroundColor: newSectionColor
        });

        if (result.success) {
            toast.success('Đã tạo section mới');
            setNewSectionName('');
            setNewSectionColor('');
            setIsCreatingSection(false);
            loadSections(activeTab);
        } else {
            toast.error('Lỗi khi tạo section');
        }
    };

    const handleReorder = async (newSections: ReviewSection[]) => {
        setSections(newSections);
        const orders = newSections.map((s, index) => ({ id: s.id, order: index }));
        const result = await reviewSectionService.reorderSections(orders);
        if (!result.success) {
            toast.error('Lỗi khi sắp xếp lại');
            loadSections(activeTab); // Rollback
        }
    };

    const handleDeleteSection = async (id: string) => {
        if (!confirm('Bạn có chắc muốn xóa section này? Các bài viết sẽ không bị xóa nhưng sẽ không còn thuộc section này.')) return;
        
        const result = await reviewSectionService.deleteSection(id);
        if (result.success) {
            toast.success('Đã xóa section');
            loadSections(activeTab);
        }
    };

    const [editingSection, setEditingSection] = useState<ReviewSection | null>(null);

    const handleUpdateSection = async () => {
        if (!editingSection) return;
        const result = await reviewSectionService.updateSection(editingSection.id, {
            name: editingSection.name,
            layoutType: editingSection.layoutType,
            backgroundColor: editingSection.backgroundColor,
            isActive: editingSection.isActive
        });

        if (result.success) {
            toast.success('Đã cập nhật section');
            setEditingSection(null);
            loadSections(activeTab);
        } else {
            toast.error('Lỗi khi cập nhật');
        }
    };

    return (
        <div className="min-h-screen bg-black text-white p-8">
            <div className="max-w-6xl mx-auto">
                {/* Edit Section Modal */}
                {editingSection && (
                    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
                        <div className="bg-[#111] border border-white/10 rounded-2xl w-full max-w-md p-8 shadow-2xl">
                            <h3 className="text-xl font-black uppercase tracking-tighter mb-6">Chỉnh sửa Section</h3>
                            <div className="space-y-5">
                                <div>
                                    <label className="block text-[10px] font-black uppercase tracking-widest text-white/30 mb-2">Tên hiển thị</label>
                                    <input 
                                        type="text"
                                        value={editingSection.name}
                                        onChange={(e) => setEditingSection({ ...editingSection, name: e.target.value })}
                                        className="w-full bg-white/5 border border-white/10 rounded-lg py-3 px-4 text-sm focus:border-[#00c28b]/50 focus:outline-none transition-all"
                                    />
                                </div>
                                <div>
                                    <label className="block text-[10px] font-black uppercase tracking-widest text-white/30 mb-2">Màu nền (Hex)</label>
                                    <div className="flex gap-3">
                                        <input 
                                            type="text"
                                            value={editingSection.backgroundColor || ''}
                                            onChange={(e) => setEditingSection({ ...editingSection, backgroundColor: e.target.value })}
                                            placeholder="#ffffff"
                                            className="flex-1 bg-white/5 border border-white/10 rounded-lg py-3 px-4 text-sm focus:border-[#00c28b]/50 focus:outline-none transition-all"
                                        />
                                        <input 
                                            type="color"
                                            value={editingSection.backgroundColor || '#ffffff'}
                                            onChange={(e) => setEditingSection({ ...editingSection, backgroundColor: e.target.value })}
                                            className="w-12 h-12 rounded-lg bg-transparent border-none cursor-pointer p-0"
                                        />
                                    </div>
                                    <p className="text-[10px] text-white/20 mt-2 italic">Ví dụ: #a78bfa (Tím), #ff6b6b (Đỏ), #ffffff (Trắng)</p>
                                </div>
                                <div>
                                    <label className="block text-[10px] font-black uppercase tracking-widest text-white/30 mb-2">Kiểu Layout</label>
                                    <div className="grid grid-cols-2 gap-2">
                                        {['SPOTLIGHT', 'SIDEBAR_LIST', 'GRID', 'COUNTDOWN'].map((type) => (
                                            <button
                                                key={type}
                                                onClick={() => setEditingSection({ ...editingSection, layoutType: type })}
                                                className={`py-2 rounded-lg border text-[10px] font-black uppercase tracking-widest transition-all ${
                                                    editingSection.layoutType === type 
                                                    ? 'bg-[#00c28b]/10 border-[#00c28b] text-[#00c28b]' 
                                                    : 'bg-white/5 border-white/10 text-white/30 hover:text-white'
                                                }`}
                                            >
                                                {type}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                                <div className="flex items-center gap-3 pt-6">
                                    <button 
                                        onClick={handleUpdateSection}
                                        className="flex-1 px-6 py-3 bg-[#00c28b] hover:bg-[#00d699] text-black rounded-lg font-black text-[10px] uppercase tracking-widest transition-all"
                                    >
                                        Lưu thay đổi
                                    </button>
                                    <button 
                                        onClick={() => setEditingSection(null)}
                                        className="px-6 py-3 bg-white/5 hover:bg-white/10 text-white/40 rounded-lg font-black text-[10px] uppercase tracking-widest transition-all"
                                    >
                                        Hủy
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                <header className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-12">
                    <div>
                        <h1 className="text-3xl font-black uppercase tracking-tighter">Biên tập nội dung</h1>
                        <p className="text-white/40 text-sm mt-1">Sắp xếp các khối layout và bài viết trên trang chủ PheREVIEWS.</p>
                    </div>
                    <div className="flex items-center gap-3">
                         <Link 
                            href="/admin/reviews/new"
                            className="flex items-center gap-2 px-6 py-3 bg-[#004d37] hover:bg-[#005d43] rounded-md font-bold text-[10px] uppercase tracking-widest transition-all"
                        >
                            <Plus className="w-4 h-4" /> Viết bài mới
                        </Link>
                        <button className="p-3 bg-white/5 hover:bg-white/10 rounded-md transition-all text-white/60">
                            <Settings2 className="w-5 h-5" />
                        </button>
                    </div>
                </header>

                {/* Main Category Tabs */}
                <div className="flex border-b border-white/10 mb-8 overflow-x-auto no-scrollbar">
                    {categories.map((cat) => (
                        <button
                            key={cat.id}
                            onClick={() => setActiveTab(cat.slug)}
                            className={`px-8 py-4 text-[10px] font-black uppercase tracking-widest transition-all relative flex-shrink-0 ${
                                activeTab === cat.slug ? 'text-[#00c28b]' : 'text-white/30 hover:text-white'
                            }`}
                        >
                            {cat.name}
                            {activeTab === cat.slug && (
                                <div className="absolute bottom-0 left-0 w-full h-[2px] bg-[#00c28b]" />
                            )}
                        </button>
                    ))}
                </div>

                {loading ? (
                    <div className="py-20 flex flex-col items-center justify-center gap-4 text-white/20 uppercase font-black tracking-widest">
                        <Loader2 className="w-8 h-8 animate-spin" />
                        Đang đồng bộ dữ liệu...
                    </div>
                ) : (
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                        {/* Sections List (2/3 width) */}
                        <div className="lg:col-span-2">
                            <div className="flex items-center justify-between mb-6">
                                <h2 className="text-sm font-black uppercase tracking-widest text-white/40 flex items-center gap-2">
                                    Cấu trúc Layout
                                    <span className="px-2 py-0.5 bg-white/5 rounded-full text-[10px] text-white/20">{sections.length}</span>
                                </h2>
                                <button 
                                    onClick={() => setIsCreatingSection(true)}
                                    className="text-[10px] font-black uppercase tracking-widest text-[#00c28b] hover:underline"
                                >
                                    + Thêm section layout
                                </button>
                            </div>

                            <SectionList 
                                sections={sections} 
                                categorySlug={activeTab}
                                onReorder={handleReorder}
                                onEdit={(s) => setEditingSection(s)}
                                onDelete={handleDeleteSection}
                            />

                            {isCreatingSection && (
                                <div className="bg-[#111] border-2 border-dashed border-[#00c28b]/30 rounded-xl p-6 mt-4">
                                    <h3 className="text-[10px] font-black uppercase tracking-widest text-white/40 mb-4">Tạo Section Layout mới</h3>
                                    <div className="space-y-4">
                                        <div>
                                            <label className="block text-[9px] font-black uppercase tracking-widest text-white/30 mb-2">Tên hiển thị</label>
                                            <input 
                                                type="text"
                                                value={newSectionName}
                                                onChange={(e) => setNewSectionName(e.target.value)}
                                                placeholder="Ví dụ: Phim Mới Cập Nhật"
                                                className="w-full bg-white/5 border border-white/10 rounded-md py-3 px-4 text-sm focus:border-[#00c28b]/50 focus:outline-none transition-all"
                                            />
                                        </div>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            <div>
                                                <label className="block text-[9px] font-black uppercase tracking-widest text-white/30 mb-2">Kiểu Layout</label>
                                                <div className="grid grid-cols-2 gap-2">
                                                    {['SPOTLIGHT', 'SIDEBAR_LIST', 'GRID', 'COUNTDOWN'].map((type) => (
                                                        <button
                                                            key={type}
                                                            onClick={() => setNewSectionLayout(type)}
                                                            className={`py-2 rounded-md border text-[9px] font-black uppercase tracking-widest transition-all ${
                                                                newSectionLayout === type 
                                                                ? 'bg-[#00c28b]/10 border-[#00c28b] text-[#00c28b]' 
                                                                : 'bg-white/5 border-white/10 text-white/30 hover:text-white'
                                                            }`}
                                                        >
                                                            {type}
                                                        </button>
                                                    ))}
                                                </div>
                                            </div>
                                            <div>
                                                <label className="block text-[9px] font-black uppercase tracking-widest text-white/30 mb-2">Màu nền</label>
                                                <div className="flex gap-2">
                                                    <input 
                                                        type="text"
                                                        value={newSectionColor}
                                                        onChange={(e) => setNewSectionColor(e.target.value)}
                                                        placeholder="#ffffff"
                                                        className="flex-1 bg-white/5 border border-white/10 rounded-md py-2 px-3 text-xs focus:border-[#00c28b]/50 focus:outline-none"
                                                    />
                                                    <input 
                                                        type="color"
                                                        value={newSectionColor || '#ffffff'}
                                                        onChange={(e) => setNewSectionColor(e.target.value)}
                                                        className="w-10 h-10 bg-transparent border-none cursor-pointer"
                                                    />
                                                </div>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-3 pt-2">
                                            <button 
                                                onClick={handleCreateSection}
                                                className="px-6 py-2 bg-[#00c28b] hover:bg-[#00d699] text-black rounded font-black text-[10px] uppercase tracking-widest transition-all"
                                            >
                                                Xác nhận
                                            </button>
                                            <button 
                                                onClick={() => setIsCreatingSection(false)}
                                                className="px-6 py-2 bg-white/5 hover:bg-white/10 text-white/40 rounded font-black text-[10px] uppercase tracking-widest transition-all"
                                            >
                                                Hủy
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {sections.length === 0 && !isCreatingSection && (
                                <div className="py-20 text-center border-2 border-dashed border-white/5 rounded-xl">
                                    <p className="text-sm font-bold text-white/20 mb-4">Chưa có khối layout nào cho chuyên mục này.</p>
                                    <button 
                                        onClick={() => setIsCreatingSection(true)}
                                        className="px-6 py-3 bg-white/5 hover:bg-white/10 rounded-md text-[10px] font-black uppercase tracking-widest transition-all"
                                    >
                                        + Thiết lập Layout đầu tiên
                                    </button>
                                </div>
                            )}
                        </div>

                        {/* Quick View / Help (1/3 width) */}
                        <div className="space-y-6">
                            <div className="bg-[#111] border border-white/10 p-6 rounded-xl">
                                <h3 className="text-[10px] font-black uppercase tracking-widest text-white/40 mb-4">Hướng dẫn</h3>
                                <div className="space-y-4 text-xs text-white/60 leading-relaxed">
                                    <p><span className="text-[#00c28b] font-black">1.</span> Chọn tab chính để quản lý (Review, Top, What to Watch).</p>
                                    <p><span className="text-[#00c28b] font-black">2.</span> Kéo thả các Section Layout để thay đổi thứ tự hiển thị trên web.</p>
                                    <p><span className="text-[#00c28b] font-black">3.</span> Mỗi Section có thể chọn kiểu layout riêng (Spotlight, Grid,...).</p>
                                    <p><span className="text-[#00c28b] font-black">4.</span> Bấm <span className="text-white font-bold">"Thêm bài"</span> trong từng Section để bắt đầu viết nội dung cho khối đó.</p>
                                </div>
                            </div>

                            <div className="bg-[#00c28b]/5 border border-[#00c28b]/20 p-6 rounded-xl">
                                <p className="text-[9px] font-black uppercase tracking-widest text-[#00c28b] mb-2">Mẹo nhỏ</p>
                                <p className="text-xs text-[#00c28b]/80 leading-relaxed italic">
                                    "Layout SPOTLIGHT thường được dùng cho các bài viết nổi bật, trong khi GRID phù hợp với danh sách phim mới cập nhật."
                                </p>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
