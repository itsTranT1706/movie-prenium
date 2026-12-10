'use client';

import React, { useState, useEffect } from 'react';
import { toast } from 'sonner';
import { Plus, Pencil, Type, Save, Trash2 } from 'lucide-react';
import { cn } from '@/shared/lib/utils';
import { AdminPageHeader, AdminPanel, adminButton, adminField, adminSurface } from '@/features/admin/components/admin-ui';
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

        toast.loading('Đang tải logo lên');
        const result = await reviewService.uploadImage(file);
        toast.dismiss();

        if (result.success && result.data) {
            setNewCat(prev => ({ ...prev, logo: result.data!.url }));
            toast.success('Đã tải logo lên');
        } else {
            toast.error('Tải logo lên thất bại');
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
            toast.success(editingCat ? 'Đã cập nhật chuyên mục' : 'Đã tạo chuyên mục');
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
        <div className="max-w-4xl space-y-8">
            <AdminPageHeader
                title="Chuyên mục"
                description="Cấu trúc chuyên mục cho tạp chí PheReviews."
            />

            {/* --- Create/Edit Category --- */}
            <AdminPanel title={editingCat ? `Sửa chuyên mục “${editingCat.name}”` : 'Thêm chuyên mục'}>
                <form onSubmit={handleCreate} className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div>
                        <label className={adminField.label}>Tên hiển thị</label>
                        <div className="relative">
                            <Type className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-admin-muted pointer-events-none" strokeWidth={1.5} />
                            <input
                                type="text"
                                placeholder="Ví dụ: Phim chiếu rạp"
                                value={newCat.name}
                                onChange={e => setNewCat(prev => ({ ...prev, name: e.target.value }))}
                                className={cn(adminField.input, 'pl-9')}
                            />
                        </div>
                    </div>

                    <div>
                        <label className={adminField.label}>Logo</label>
                        <div className="flex items-center gap-3">
                            <label className="relative w-16 h-9 shrink-0 rounded-lg bg-admin-card border border-dashed border-admin-line overflow-hidden flex items-center justify-center cursor-pointer hover:border-admin-secondary/40 transition-colors duration-150 ease-admin">
                                {newCat.logo ? (
                                    <img src={newCat.logo} className="w-full h-full object-contain" alt="Logo" />
                                ) : (
                                    <Plus className="w-4 h-4 text-admin-muted" strokeWidth={1.5} />
                                )}
                                <input type="file" className="hidden" accept="image/*" onChange={handleUpload} />
                                <span className="sr-only">Tải logo lên</span>
                            </label>
                            <span className="text-xs text-admin-muted">PNG hoặc SVG nền trong suốt</span>
                        </div>
                    </div>

                    <div>
                        <label className={adminField.label}>Màu chủ đạo</label>
                        <div className="flex gap-2">
                            <input
                                type="text"
                                placeholder="#004d37"
                                value={newCat.color}
                                onChange={e => setNewCat(prev => ({ ...prev, color: e.target.value }))}
                                className={cn(adminField.input, 'flex-1 font-admin-mono')}
                            />
                            <input
                                type="color"
                                value={newCat.color || '#004d37'}
                                onChange={e => setNewCat(prev => ({ ...prev, color: e.target.value }))}
                                className="w-9 h-9 shrink-0 rounded-lg bg-admin-card border border-admin-line cursor-pointer p-1"
                                aria-label="Chọn màu"
                            />
                        </div>
                    </div>

                    <div className="md:col-span-2 flex justify-end gap-2 pt-1">
                        {editingCat && (
                            <button type="button" onClick={cancelEdit} className={adminButton.ghost}>
                                Hủy
                            </button>
                        )}
                        <button type="submit" disabled={loading} className={adminButton.primary}>
                            <Save className="w-4 h-4" strokeWidth={1.5} />
                            {loading ? 'Đang lưu' : editingCat ? 'Cập nhật' : 'Tạo chuyên mục'}
                        </button>
                    </div>
                </form>
            </AdminPanel>

            {/* --- Category List --- */}
            <AdminPanel title="Danh sách chuyên mục" bodyClassName="px-3 pb-3">
                {categories.length === 0 ? (
                    <p className="px-3 py-6 text-sm text-admin-muted">Chưa có chuyên mục nào</p>
                ) : (
                    <ul className="divide-y divide-admin-line">
                        {categories.map(cat => (
                            <li key={cat.id} className="h-14 px-3 flex items-center justify-between gap-4">
                                <div className="flex items-center gap-3 min-w-0">
                                    <span
                                        className="w-3 h-3 rounded-full shrink-0 border border-admin-line"
                                        style={{ backgroundColor: cat.color || '#004d37' }}
                                        aria-hidden
                                    />
                                    <div className="min-w-0">
                                        <h3 className="text-sm text-admin-text truncate">{cat.name}</h3>
                                        <p className={cn(adminSurface.mono, 'text-xs text-admin-muted truncate')}>{cat.slug}</p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-1 shrink-0">
                                    <button onClick={() => startEdit(cat)} className={cn(adminButton.icon, 'w-8 h-8')} aria-label={`Sửa ${cat.name}`}>
                                        <Pencil className="w-4 h-4" strokeWidth={1.5} />
                                    </button>
                                    <button
                                        onClick={() => handleDelete(cat.id)}
                                        className={cn(adminButton.icon, 'w-8 h-8 hover:text-admin-negative')}
                                        aria-label={`Xóa ${cat.name}`}
                                    >
                                        <Trash2 className="w-4 h-4" strokeWidth={1.5} />
                                    </button>
                                </div>
                            </li>
                        ))}
                    </ul>
                )}
            </AdminPanel>
        </div>
    );
}
