'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Plus, Settings2, Loader2 } from 'lucide-react';
import { AdminEmpty, AdminModal, AdminPageHeader } from '@/features/admin/components/admin-ui';
import { Badge } from '@/features/admin/ui/badge';
import { Button } from '@/features/admin/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/features/admin/ui/card';
import { Field, FieldDescription, FieldGroup, FieldLabel } from '@/features/admin/ui/field';
import { Input } from '@/features/admin/ui/input';
import { Tabs, TabsList, TabsTrigger } from '@/features/admin/ui/tabs';
import { ToggleGroup, ToggleGroupItem } from '@/features/admin/ui/toggle-group';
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
        <div className="space-y-6">
            {/* Edit Section Modal */}
            {editingSection && (
                <AdminModal
                    open
                    onClose={() => setEditingSection(null)}
                    title="Sửa section"
                    description="Đổi tên, màu nền và kiểu layout của khối."
                    size="sm"
                    footer={
                        <>
                            <Button variant="outline" onClick={() => setEditingSection(null)}>
                                Hủy
                            </Button>
                            <Button onClick={handleUpdateSection}>Lưu thay đổi</Button>
                        </>
                    }
                >
                    <FieldGroup>
                        <Field>
                            <FieldLabel htmlFor="edit-section-name">Tên hiển thị</FieldLabel>
                            <Input
                                id="edit-section-name"
                                type="text"
                                value={editingSection.name}
                                onChange={(e) => setEditingSection({ ...editingSection, name: e.target.value })}
                            />
                        </Field>
                        <Field>
                            <FieldLabel htmlFor="edit-section-color">Màu nền</FieldLabel>
                            <ColorField
                                id="edit-section-color"
                                value={editingSection.backgroundColor || ''}
                                onChange={(value) => setEditingSection({ ...editingSection, backgroundColor: value })}
                            />
                            <FieldDescription>Mã hex, ví dụ #a78bfa, #ff6b6b, #ffffff</FieldDescription>
                        </Field>
                        <Field>
                            <FieldLabel>Kiểu layout</FieldLabel>
                            <LayoutPicker
                                value={editingSection.layoutType}
                                onChange={(type) => setEditingSection({ ...editingSection, layoutType: type })}
                            />
                        </Field>
                    </FieldGroup>
                </AdminModal>
            )}

            <AdminPageHeader
                title="Biên tập nội dung"
                description="Sắp xếp các khối layout và bài viết trên trang chủ PheREVIEWS."
                actions={
                    <>
                        <Button variant="outline" size="icon" aria-label="Cài đặt">
                            <Settings2 />
                        </Button>
                        <Button nativeButton={false} render={<Link href="/admin/reviews/new" />}>
                            <Plus />
                            Viết bài mới
                        </Button>
                    </>
                }
            />

            {/* Main Category Tabs */}
            <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as string)}>
                <div className="no-scrollbar overflow-x-auto border-b">
                    <TabsList variant="line" className="h-10">
                        {categories.map((cat) => (
                            <TabsTrigger key={cat.id} value={cat.slug} className="flex-none px-3">
                                {cat.name}
                            </TabsTrigger>
                        ))}
                    </TabsList>
                </div>
            </Tabs>

            {loading ? (
                <div className="flex items-center justify-center gap-2 py-20 text-sm text-ad-muted-foreground">
                    <Loader2 className="size-4 animate-spin" />
                    Đang tải
                </div>
            ) : (
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-3 lg:items-start">
                    {/* Sections List (2/3 width) */}
                    <div className="space-y-4 lg:col-span-2">
                        <div className="flex items-center justify-between">
                            <h2 className="flex items-center gap-2 text-base font-semibold text-ad-foreground">
                                Cấu trúc layout
                                <Badge variant="secondary" className="font-admin-mono tabular-nums">
                                    {sections.length}
                                </Badge>
                            </h2>
                            <Button variant="outline" size="sm" onClick={() => setIsCreatingSection(true)}>
                                <Plus />
                                Thêm section
                            </Button>
                        </div>

                        <SectionList
                            sections={sections}
                            categorySlug={activeTab}
                            onReorder={handleReorder}
                            onEdit={(s) => setEditingSection(s)}
                            onDelete={handleDeleteSection}
                        />

                        {isCreatingSection && (
                            <Card>
                                <CardHeader>
                                    <CardTitle>Section mới</CardTitle>
                                    <CardDescription>Khối mới được thêm vào cuối chuyên mục đang chọn.</CardDescription>
                                </CardHeader>
                                <CardContent>
                                    <FieldGroup>
                                        <Field>
                                            <FieldLabel htmlFor="new-section-name">Tên hiển thị</FieldLabel>
                                            <Input
                                                id="new-section-name"
                                                type="text"
                                                value={newSectionName}
                                                onChange={(e) => setNewSectionName(e.target.value)}
                                                placeholder="Ví dụ: Phim mới cập nhật"
                                            />
                                        </Field>
                                        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                                            <Field>
                                                <FieldLabel>Kiểu layout</FieldLabel>
                                                <LayoutPicker value={newSectionLayout} onChange={setNewSectionLayout} />
                                            </Field>
                                            <Field>
                                                <FieldLabel htmlFor="new-section-color">Màu nền</FieldLabel>
                                                <ColorField id="new-section-color" value={newSectionColor} onChange={setNewSectionColor} />
                                            </Field>
                                        </div>
                                    </FieldGroup>
                                </CardContent>
                                <CardFooter className="justify-end gap-2 border-t">
                                    <Button variant="outline" onClick={() => setIsCreatingSection(false)}>
                                        Hủy
                                    </Button>
                                    <Button onClick={handleCreateSection}>Tạo section</Button>
                                </CardFooter>
                            </Card>
                        )}

                        {sections.length === 0 && !isCreatingSection && (
                            <AdminEmpty
                                title="Chuyên mục này chưa có khối layout nào"
                                action={
                                    <Button variant="outline" onClick={() => setIsCreatingSection(true)}>
                                        <Plus />
                                        Thêm layout đầu tiên
                                    </Button>
                                }
                            />
                        )}
                    </div>

                    {/* Quick View / Help (1/3 width) */}
                    <Card>
                        <CardHeader>
                            <CardTitle>Hướng dẫn</CardTitle>
                            <CardDescription>Cách sắp xếp trang PheREVIEWS.</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <ol className="space-y-3 text-sm leading-6 text-ad-foreground/85">
                                {[
                                    'Chọn tab chuyên mục cần quản lý (Review, Top, What to Watch).',
                                    'Kéo thả các section để đổi thứ tự hiển thị trên web.',
                                    'Mỗi section có kiểu layout riêng (Spotlight, Grid…).',
                                    'Bấm “Thêm bài” trong từng section để viết nội dung cho khối đó.',
                                ].map((step, i) => (
                                    <li key={i} className="flex gap-3">
                                        <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-ad-primary/10 font-admin-mono text-xs tabular-nums text-ad-primary">
                                            {i + 1}
                                        </span>
                                        <span>{step}</span>
                                    </li>
                                ))}
                            </ol>
                        </CardContent>
                        <CardFooter className="border-t text-sm leading-6 text-ad-muted-foreground">
                            Spotlight hợp với bài nổi bật. Grid hợp với danh sách phim mới cập nhật.
                        </CardFooter>
                    </Card>
                </div>
            )}
        </div>
    );
}

const LAYOUT_TYPES: { value: string; label: string }[] = [
    { value: 'SPOTLIGHT', label: 'Spotlight' },
    { value: 'SIDEBAR_LIST', label: 'Danh sách bên' },
    { value: 'GRID', label: 'Lưới' },
    { value: 'COUNTDOWN', label: 'Đếm ngược' },
];

function LayoutPicker({ value, onChange }: { value: string; onChange: (type: string) => void }) {
    return (
        <ToggleGroup
            variant="outline"
            value={[value]}
            onValueChange={(next) => {
                if (next.length > 0) onChange(next[next.length - 1] as string);
            }}
            className="grid w-full grid-cols-2"
        >
            {LAYOUT_TYPES.map((type) => (
                <ToggleGroupItem
                    key={type.value}
                    value={type.value}
                    className="w-full data-pressed:border-ad-primary/40 data-pressed:bg-ad-primary/10 data-pressed:text-ad-foreground"
                >
                    {type.label}
                </ToggleGroupItem>
            ))}
        </ToggleGroup>
    );
}

function ColorField({ id, value, onChange }: { id?: string; value: string; onChange: (value: string) => void }) {
    return (
        <div className="flex gap-2">
            <Input
                id={id}
                type="text"
                value={value}
                onChange={(e) => onChange(e.target.value)}
                placeholder="#ffffff"
                className="flex-1 font-admin-mono"
            />
            <input
                type="color"
                value={value || '#ffffff'}
                onChange={(e) => onChange(e.target.value)}
                className="size-9 shrink-0 cursor-pointer rounded-md border border-ad-input bg-ad-input/30 p-1"
                aria-label="Chọn màu"
            />
        </div>
    );
}
