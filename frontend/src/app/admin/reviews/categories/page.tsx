'use client';

import React, { useState, useEffect } from 'react';
import { toast } from 'sonner';
import { Plus, Layout, Type, List, Grid, Save, Trash2 } from 'lucide-react';
import { reviewService, ReviewCategory } from '@/features/reviews/api/review.service';

export default function AdminCategoriesPage() {
    const [categories, setCategories] = useState<ReviewCategory[]>([]);
    const [loading, setLoading] = useState(false);
    const [newCat, setNewCat] = useState({ name: '', logo: '', color: '' });
    const [editingCat, setEditingCat] = useState<ReviewCategory | null>(null);

    useEffect(() => {
        loadCategories();
    }, []);

    const loadCategories = async () => {
        const result = await reviewService.getCategories();
        if (result.success && result.data) setCategories(result.data);
    };

    const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        toast.loading('Uploading logo...');
        const result = await reviewService.uploadImage(file);
        toast.dismiss();

        if (result.success && result.data) {
            setNewCat(prev => ({ ...prev, logo: result.data!.url }));
            toast.success('Logo uploaded!');
        } else {
            toast.error('Upload failed');
        }
    };

    const handleCreate = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newCat.name) return toast.error('Nhập tên chuyên mục');

        setLoading(true);
        
        let result;
        if (editingCat) {
            result = await reviewService.updateCategory(editingCat.id, newCat);
        } else {
            result = await reviewService.createCategory(newCat);
        }

        if (result.success) {
            toast.success(editingCat ? 'Đã cập nhật!' : 'Đã tạo chuyên mục!');
            cancelEdit();
            loadCategories();
        } else {
            toast.error(result.error || 'Lỗi khi xử lý');
        }
        setLoading(false);
    };

    const handleDelete = async (id: string) => {
        if (!confirm('Bạn có chắc muốn xóa chuyên mục này?')) return;
        
        const result = await reviewService.deleteCategory(id);
        if (result.success) {
            toast.success('Đã xóa chuyên mục');
            loadCategories();
        } else {
            toast.error('Lỗi khi xóa');
        }
    };

    const startEdit = (cat: ReviewCategory) => {
        setEditingCat(cat);
        setNewCat({
            name: cat.name,
            logo: '', // Assuming logo is not in the cat interface or we just keep it empty for now
            color: cat.color || ''
        });
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const cancelEdit = () => {
        setEditingCat(null);
        setNewCat({ name: '', logo: '', color: '' });
    };

    return (
        <div className="min-h-screen bg-black text-white p-8 lg:p-12">
            <div className="max-w-4xl mx-auto">
                <header className="mb-12">
                    <h1 className="text-3xl font-black uppercase tracking-tighter mb-2">Quản lý Chuyên mục</h1>
                    <p className="text-white/40 text-sm">Thiết lập cấu trúc và layout cho tạp chí PheReviews của bạn.</p>
                </header>

                {/* --- Create/Edit Category --- */}
                <div className="bg-[#111] border border-white/10 rounded-xl p-8 mb-12">
                    <h2 className="text-xs font-black uppercase tracking-[0.2em] text-white/40 mb-6 flex items-center gap-2">
                        {editingCat ? <Save className="w-4 h-4" /> : <Plus className="w-4 h-4" />} 
                        {editingCat ? 'Chỉnh sửa chuyên mục' : 'Thêm chuyên mục mới'}
                    </h2>
                    <form onSubmit={handleCreate} className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-2">
                            <label className="text-[10px] font-black text-white/60 uppercase tracking-widest">Tên hiển thị</label>
                            <div className="relative">
                                <Type className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
                                <input
                                    type="text"
                                    placeholder="Ví dụ: Phim Chiếu Rạp"
                                    value={newCat.name}
                                    onChange={e => setNewCat(prev => ({ ...prev, name: e.target.value }))}
                                    className="w-full bg-white/5 border border-white/10 rounded-md py-3 pl-10 pr-3 text-sm focus:border-white/30 focus:outline-none"
                                />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <label className="text-[10px] font-black text-white/60 uppercase tracking-widest">Logo Chuyên mục</label>
                            <div className="flex items-center gap-4">
                                <div className="w-16 h-10 rounded bg-white/5 border border-white/10 overflow-hidden flex items-center justify-center relative group">
                                    {newCat.logo ? (
                                        <img src={newCat.logo} className="w-full h-full object-contain" alt="Logo" />
                                    ) : (
                                        <Plus className="w-4 h-4 text-white/20" />
                                    )}
                                    <label className="absolute inset-0 cursor-pointer">
                                        <input type="file" className="hidden" accept="image/*" onChange={handleUpload} />
                                    </label>
                                </div>
                                <span className="text-[10px] text-white/30 italic">Upload ảnh PNG/SVG (Trong suốt)</span>
                            </div>
                        </div>

                        <div className="space-y-2">
                            <label className="text-[10px] font-black text-white/60 uppercase tracking-widest">Màu chủ đạo (Theme Color)</label>
                            <div className="flex gap-2">
                                <input
                                    type="text"
                                    placeholder="#004d37"
                                    value={newCat.color}
                                    onChange={e => setNewCat(prev => ({ ...prev, color: e.target.value }))}
                                    className="flex-1 bg-white/5 border border-white/10 rounded-md py-3 px-4 text-sm focus:border-white/30 focus:outline-none"
                                />
                                <input
                                    type="color"
                                    value={newCat.color || '#004d37'}
                                    onChange={e => setNewCat(prev => ({ ...prev, color: e.target.value }))}
                                    className="w-12 h-12 bg-transparent border-none cursor-pointer"
                                />
                            </div>
                        </div>

                        <div className="md:col-span-2 flex justify-end gap-3 pt-4">
                            {editingCat && (
                                <button
                                    type="button"
                                    onClick={cancelEdit}
                                    className="px-6 py-3 bg-white/5 hover:bg-white/10 rounded-md font-bold text-xs uppercase tracking-[0.2em] transition-all"
                                >
                                    Hủy bỏ
                                </button>
                            )}
                            <button
                                type="submit"
                                disabled={loading}
                                className="px-8 py-3 bg-[#004d37] hover:bg-[#005d43] disabled:opacity-50 rounded-md font-bold text-xs uppercase tracking-[0.2em] transition-all flex items-center gap-2"
                            >
                                <Save className="w-4 h-4" />
                                {loading ? 'Đang lưu...' : editingCat ? 'Cập nhật' : 'Tạo ngay'}
                            </button>
                        </div>
                    </form>
                </div>

                {/* --- Category List --- */}
                <div className="space-y-4">
                    <h2 className="text-xs font-black uppercase tracking-[0.2em] text-white/40 mb-6">Danh sách hiện có</h2>
                    {categories.map(cat => (
                        <div key={cat.id} className="bg-[#111] border border-white/10 rounded-lg p-4 flex items-center justify-between group hover:border-white/20 transition-all">
                            <div className="flex items-center gap-4">
                                <div className="w-10 h-10 rounded bg-white/5 flex items-center justify-center">
                                    <div className="w-4 h-4 rounded-full" style={{ backgroundColor: cat.color || '#004d37' }} />
                                </div>
                                <div>
                                    <h3 className="font-bold text-sm uppercase tracking-wide">{cat.name}</h3>
                                    <p className="text-[10px] text-white/40 font-black tracking-widest uppercase mt-1">
                                        Slug: <span className="text-white/60">{cat.slug}</span>
                                    </p>
                                </div>
                            </div>
                            <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                <button 
                                    onClick={() => startEdit(cat)}
                                    className="p-2 hover:bg-white/5 rounded-md text-white/40 hover:text-white transition-colors"
                                >
                                    <Layout className="w-4 h-4" />
                                </button>
                                <button 
                                    onClick={() => handleDelete(cat.id)}
                                    className="p-2 hover:bg-white/5 rounded-md text-white/40 hover:text-red-500 transition-colors"
                                >
                                    <Trash2 className="w-4 h-4" />
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
