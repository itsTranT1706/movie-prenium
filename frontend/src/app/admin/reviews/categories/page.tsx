'use client';

import React, { useState, useEffect } from 'react';
import { toast } from 'sonner';
import { Plus, Pencil, Type, Save, Trash2 } from 'lucide-react';
import { AdminPageHeader } from '@/features/admin/components/admin-ui';
import { Button } from '@/features/admin/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/features/admin/ui/card';
import { Field, FieldDescription, FieldGroup, FieldLabel } from '@/features/admin/ui/field';
import { Input } from '@/features/admin/ui/input';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/features/admin/ui/input-group';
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
        <div className="max-w-4xl space-y-6">
            <AdminPageHeader
                title="Chuyên mục"
                description="Cấu trúc chuyên mục cho tạp chí PheReviews."
            />

            {/* --- Create/Edit Category --- */}
            <Card>
                <CardHeader>
                    <CardTitle>{editingCat ? `Sửa chuyên mục “${editingCat.name}”` : 'Thêm chuyên mục'}</CardTitle>
                    <CardDescription>Tên, logo và màu chủ đạo hiển thị trên PheReviews.</CardDescription>
                </CardHeader>
                <form onSubmit={handleCreate}>
                    <CardContent>
                        <FieldGroup className="grid grid-cols-1 gap-6 md:grid-cols-2">
                            <Field>
                                <FieldLabel htmlFor="category-name">Tên hiển thị</FieldLabel>
                                <InputGroup>
                                    <InputGroupAddon>
                                        <Type />
                                    </InputGroupAddon>
                                    <InputGroupInput
                                        id="category-name"
                                        type="text"
                                        placeholder="Ví dụ: Phim chiếu rạp"
                                        value={newCat.name}
                                        onChange={e => setNewCat(prev => ({ ...prev, name: e.target.value }))}
                                    />
                                </InputGroup>
                            </Field>

                            <Field>
                                <FieldLabel htmlFor="category-logo">Logo</FieldLabel>
                                <div className="flex items-center gap-3">
                                    <label
                                        htmlFor="category-logo"
                                        className="relative flex h-9 w-16 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-md border border-dashed border-ad-input bg-ad-input/30 transition-colors hover:border-ad-ring"
                                    >
                                        {newCat.logo ? (
                                            <img src={newCat.logo} className="h-full w-full object-contain" alt="Logo" />
                                        ) : (
                                            <Plus className="size-4 text-ad-muted-foreground" />
                                        )}
                                        <input id="category-logo" type="file" className="hidden" accept="image/*" onChange={handleUpload} />
                                        <span className="sr-only">Tải logo lên</span>
                                    </label>
                                    <FieldDescription>PNG hoặc SVG nền trong suốt</FieldDescription>
                                </div>
                            </Field>

                            <Field>
                                <FieldLabel htmlFor="category-color">Màu chủ đạo</FieldLabel>
                                <div className="flex gap-2">
                                    <Input
                                        id="category-color"
                                        type="text"
                                        placeholder="#004d37"
                                        value={newCat.color}
                                        onChange={e => setNewCat(prev => ({ ...prev, color: e.target.value }))}
                                        className="flex-1 font-admin-mono"
                                    />
                                    <input
                                        type="color"
                                        value={newCat.color || '#004d37'}
                                        onChange={e => setNewCat(prev => ({ ...prev, color: e.target.value }))}
                                        className="size-9 shrink-0 cursor-pointer rounded-md border border-ad-input bg-ad-input/30 p-1"
                                        aria-label="Chọn màu"
                                    />
                                </div>
                            </Field>
                        </FieldGroup>
                    </CardContent>
                    <CardFooter className="mt-6 justify-end gap-2 border-t">
                        {editingCat && (
                            <Button type="button" variant="outline" onClick={cancelEdit}>
                                Hủy
                            </Button>
                        )}
                        <Button type="submit" disabled={loading}>
                            <Save />
                            {loading ? 'Đang lưu' : editingCat ? 'Cập nhật' : 'Tạo chuyên mục'}
                        </Button>
                    </CardFooter>
                </form>
            </Card>

            {/* --- Category List --- */}
            <Card className="gap-0 pb-0">
                <CardHeader className="border-b pb-4">
                    <CardTitle>Danh sách chuyên mục</CardTitle>
                    <CardDescription>
                        <span className="font-admin-mono tabular-nums">{categories.length}</span> chuyên mục
                    </CardDescription>
                </CardHeader>
                <CardContent className="px-0">
                    {categories.length === 0 ? (
                        <p className="px-6 py-6 text-sm text-ad-muted-foreground">Chưa có chuyên mục nào</p>
                    ) : (
                        <ul className="divide-y">
                            {categories.map(cat => (
                                <li key={cat.id} className="flex h-14 items-center justify-between gap-4 px-6 transition-colors hover:bg-ad-muted/50">
                                    <div className="flex min-w-0 items-center gap-3">
                                        <span
                                            className="size-3 shrink-0 rounded-full border"
                                            style={{ backgroundColor: cat.color || '#004d37' }}
                                            aria-hidden
                                        />
                                        <div className="min-w-0">
                                            <h3 className="truncate text-sm font-medium text-ad-foreground">{cat.name}</h3>
                                            <p className="truncate font-admin-mono text-xs text-ad-muted-foreground">{cat.slug}</p>
                                        </div>
                                    </div>
                                    <div className="flex shrink-0 items-center gap-1">
                                        <Button variant="ghost" size="icon-sm" onClick={() => startEdit(cat)} aria-label={`Sửa ${cat.name}`}>
                                            <Pencil />
                                        </Button>
                                        <Button
                                            variant="ghost"
                                            size="icon-sm"
                                            onClick={() => handleDelete(cat.id)}
                                            className="hover:bg-ad-destructive/10 hover:text-ad-destructive"
                                            aria-label={`Xóa ${cat.name}`}
                                        >
                                            <Trash2 />
                                        </Button>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
