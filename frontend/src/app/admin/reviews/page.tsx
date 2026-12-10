'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Plus, Settings2, Loader2 } from 'lucide-react';
import { cn } from '@/shared/lib/utils';
import {
    AdminEmpty,
    AdminModal,
    AdminPageHeader,
    AdminPanel,
    adminButton,
    adminField,
    adminSurface,
} from '@/features/admin/components/admin-ui';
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
        <div className="space-y-8">
            {/* Edit Section Modal */}
            {editingSection && (
                <AdminModal
                    open
                    onClose={() => setEditingSection(null)}
                    title="Sửa section"
                    size="sm"
                    footer={
                        <>
                            <button onClick={() => setEditingSection(null)} className={adminButton.ghost}>
                                Hủy
                            </button>
                            <button onClick={handleUpdateSection} className={adminButton.primary}>
                                Lưu thay đổi
                            </button>
                        </>
                    }
                >
                    <div className="space-y-5">
                        <div>
                            <label className={adminField.label}>Tên hiển thị</label>
                            <input
                                type="text"
                                value={editingSection.name}
                                onChange={(e) => setEditingSection({ ...editingSection, name: e.target.value })}
                                className={adminField.input}
                            />
                        </div>
                        <div>
                            <label className={adminField.label}>Màu nền</label>
                            <ColorField
                                value={editingSection.backgroundColor || ''}
                                onChange={(value) => setEditingSection({ ...editingSection, backgroundColor: value })}
                            />
                            <p className={adminField.hint}>Mã hex, ví dụ #a78bfa, #ff6b6b, #ffffff</p>
                        </div>
                        <div>
                            <label className={adminField.label}>Kiểu layout</label>
                            <LayoutPicker
                                value={editingSection.layoutType}
                                onChange={(type) => setEditingSection({ ...editingSection, layoutType: type })}
                            />
                        </div>
                    </div>
                </AdminModal>
            )}

            <AdminPageHeader
                title="Biên tập nội dung"
                description="Sắp xếp các khối layout và bài viết trên trang chủ PheREVIEWS."
                actions={
                    <>
                        <button className={adminButton.icon} aria-label="Cài đặt">
                            <Settings2 className="w-[18px] h-[18px]" strokeWidth={1.5} />
                        </button>
                        <Link href="/admin/reviews/new" className={adminButton.primary}>
                            <Plus className="w-4 h-4" strokeWidth={1.5} />
                            Viết bài mới
                        </Link>
                    </>
                }
            />

            {/* Main Category Tabs */}
            <div className="flex gap-1 border-b border-admin-line overflow-x-auto no-scrollbar" role="tablist">
                {categories.map((cat) => {
                    const isActive = activeTab === cat.slug;
                    return (
                        <button
                            key={cat.id}
                            role="tab"
                            aria-selected={isActive}
                            onClick={() => setActiveTab(cat.slug)}
                            className={cn(
                                'relative h-10 px-4 text-sm shrink-0 transition-colors duration-150 ease-admin',
                                isActive ? 'text-admin-text' : 'text-admin-muted hover:text-admin-secondary'
                            )}
                        >
                            {cat.name}
                            {isActive && <span className="absolute bottom-0 left-4 right-4 h-0.5 rounded-full bg-admin-accent" />}
                        </button>
                    );
                })}
            </div>

            {loading ? (
                <div className="py-20 flex items-center justify-center gap-2 text-sm text-admin-muted">
                    <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.5} />
                    Đang tải
                </div>
            ) : (
                <div className="grid grid-cols-1 lg:grid-cols-3 lg:items-start gap-6">
                    {/* Sections List (2/3 width) */}
                    <div className="lg:col-span-2 space-y-4">
                        <div className="flex items-center justify-between">
                            <h2 className="flex items-center gap-2 text-base font-medium text-admin-text">
                                Cấu trúc layout
                                <span className={cn(adminSurface.mono, 'text-sm font-normal text-admin-muted')}>{sections.length}</span>
                            </h2>
                            <button onClick={() => setIsCreatingSection(true)} className={cn(adminButton.ghost, adminButton.sm)}>
                                <Plus className="w-4 h-4" strokeWidth={1.5} />
                                Thêm section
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
                            <AdminPanel title="Section mới">
                                <div className="space-y-5">
                                    <div>
                                        <label className={adminField.label}>Tên hiển thị</label>
                                        <input
                                            type="text"
                                            value={newSectionName}
                                            onChange={(e) => setNewSectionName(e.target.value)}
                                            placeholder="Ví dụ: Phim mới cập nhật"
                                            className={adminField.input}
                                        />
                                    </div>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                        <div>
                                            <label className={adminField.label}>Kiểu layout</label>
                                            <LayoutPicker value={newSectionLayout} onChange={setNewSectionLayout} />
                                        </div>
                                        <div>
                                            <label className={adminField.label}>Màu nền</label>
                                            <ColorField value={newSectionColor} onChange={setNewSectionColor} />
                                        </div>
                                    </div>
                                    <div className="flex items-center justify-end gap-2 pt-1">
                                        <button onClick={() => setIsCreatingSection(false)} className={adminButton.ghost}>
                                            Hủy
                                        </button>
                                        <button onClick={handleCreateSection} className={adminButton.primary}>
                                            Tạo section
                                        </button>
                                    </div>
                                </div>
                            </AdminPanel>
                        )}

                        {sections.length === 0 && !isCreatingSection && (
                            <AdminEmpty
                                title="Chuyên mục này chưa có khối layout nào"
                                action={
                                    <button onClick={() => setIsCreatingSection(true)} className={adminButton.secondary}>
                                        <Plus className="w-4 h-4" strokeWidth={1.5} />
                                        Thêm layout đầu tiên
                                    </button>
                                }
                            />
                        )}
                    </div>

                    {/* Quick View / Help (1/3 width) */}
                    <AdminPanel title="Hướng dẫn">
                        <ol className="space-y-3 text-sm text-admin-secondary leading-6">
                            {[
                                'Chọn tab chuyên mục cần quản lý (Review, Top, What to Watch).',
                                'Kéo thả các section để đổi thứ tự hiển thị trên web.',
                                'Mỗi section có kiểu layout riêng (Spotlight, Grid…).',
                                'Bấm “Thêm bài” trong từng section để viết nội dung cho khối đó.',
                            ].map((step, i) => (
                                <li key={i} className="flex gap-3">
                                    <span className={cn(adminSurface.mono, 'text-admin-muted')}>{i + 1}</span>
                                    <span>{step}</span>
                                </li>
                            ))}
                        </ol>
                        <p className="mt-5 pt-4 border-t border-admin-line text-sm text-admin-muted leading-6">
                            Spotlight hợp với bài nổi bật. Grid hợp với danh sách phim mới cập nhật.
                        </p>
                    </AdminPanel>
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
        <div className="grid grid-cols-2 gap-2">
            {LAYOUT_TYPES.map((type) => {
                const isActive = value === type.value;
                return (
                    <button
                        key={type.value}
                        type="button"
                        aria-pressed={isActive}
                        onClick={() => onChange(type.value)}
                        className={cn(
                            'h-9 rounded-lg border text-sm transition-colors duration-150 ease-admin',
                            isActive
                                ? 'bg-admin-raised border-admin-secondary/40 text-admin-text'
                                : 'bg-admin-card border-admin-line text-admin-muted hover:text-admin-secondary'
                        )}
                    >
                        {type.label}
                    </button>
                );
            })}
        </div>
    );
}

function ColorField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
    return (
        <div className="flex gap-2">
            <input
                type="text"
                value={value}
                onChange={(e) => onChange(e.target.value)}
                placeholder="#ffffff"
                className={cn(adminField.input, 'flex-1 font-admin-mono')}
            />
            <input
                type="color"
                value={value || '#ffffff'}
                onChange={(e) => onChange(e.target.value)}
                className="w-9 h-9 shrink-0 rounded-lg bg-admin-card border border-admin-line cursor-pointer p-1"
                aria-label="Chọn màu"
            />
        </div>
    );
}
