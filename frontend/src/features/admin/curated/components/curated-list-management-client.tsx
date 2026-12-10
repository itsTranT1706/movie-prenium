'use client';

import React, { useState, useEffect } from 'react';
import { Reorder } from 'framer-motion';
import {
    Plus, Search, Loader2, List, Edit2, Trash2,
    ArrowRight, GripVertical, Eye,
    Monitor, Save,
} from 'lucide-react';
import { apiClient } from '@/shared/lib/api';
import { toast } from 'sonner';
import { cn } from '@/shared/lib/utils';
import Link from 'next/link';
import { CuratedListFormModal } from './curated-list-form-modal';
import {
    AdminPageHeader,
    AdminEmpty,
    StatusLabel,
    adminButton,
    adminField,
    adminSurface,
} from '@/features/admin/components/admin-ui';

export interface AdminCuratedList {
    id: string;
    key: string;
    title: string;
    layoutType: string;
    isActive: boolean;
    order: number;
    description?: string;
}

/** Neutral wireframe block used by the layout previews. */
const block = 'bg-admin-raised border border-admin-line';

/**
 * Visual Mini Preview for each Layout Type
 */
function LayoutPreview({ type }: { type: string }) {
    switch (type) {
        case 'HERO_BANNER':
            return (
                <div className={cn('w-full aspect-[21/9] rounded-lg p-3 flex flex-col justify-end gap-2 overflow-hidden', block)}>
                    <div className="w-1/2 h-2.5 bg-admin-muted/40 rounded" />
                    <div className="w-1/3 h-2 bg-admin-muted/20 rounded" />
                    <div className="flex gap-2 mt-1">
                        <div className="w-12 h-4 bg-admin-accent rounded" />
                        <div className="w-12 h-4 bg-admin-muted/20 rounded" />
                    </div>
                </div>
            );
        case 'BACKDROP_ROW':
            return (
                <div className="flex gap-2 overflow-hidden">
                    {[1, 2, 3].map(i => (
                        <div key={i} className={cn('relative flex-shrink-0 w-28 aspect-video rounded-lg', block)}>
                            <div className="absolute bottom-2 left-2 w-12 h-1.5 bg-admin-muted/40 rounded-full" />
                        </div>
                    ))}
                </div>
            );
        case 'TOP_10':
            return (
                <div className="flex gap-4 overflow-hidden items-end pl-2">
                    {[1, 2, 3].map(i => (
                        <div key={i} className={cn('relative flex-shrink-0 w-12 aspect-[2/3] rounded-lg', block)}>
                            <span className="absolute -bottom-2 -left-2 font-admin-mono text-lg text-admin-muted select-none">{i}</span>
                        </div>
                    ))}
                </div>
            );
        case 'UPCOMING':
            return (
                <div className="flex gap-2 overflow-hidden">
                    {[1, 2, 3].map(i => (
                        <div key={i} className={cn('relative flex-shrink-0 w-24 aspect-[16/10] rounded-lg', block)}>
                            <div className="absolute top-1.5 left-1.5 w-5 h-1.5 bg-admin-accent rounded-full" />
                            <div className="absolute bottom-2 left-2 w-10 h-1.5 bg-admin-muted/30 rounded-full" />
                        </div>
                    ))}
                </div>
            );
        case 'ANIME':
            return (
                <div className={cn('w-full aspect-[21/9] rounded-lg p-3 flex gap-3 overflow-hidden', block)}>
                    <div className="relative flex-1 h-full bg-admin-muted/10 rounded-md">
                        <div className="absolute bottom-3 left-3 w-16 h-2.5 bg-admin-muted/40 rounded-full" />
                    </div>
                    <div className="w-12 h-full space-y-2">
                        {[1, 2, 3].map(i => <div key={i} className="w-full h-4 bg-admin-muted/10 rounded" />)}
                    </div>
                </div>
            );
        case 'COUNTRY_ROW':
            return (
                <div className="flex gap-4 items-center">
                    <div className="w-16 flex flex-col gap-1.5 flex-shrink-0">
                        <div className="w-full h-2 bg-admin-muted/40 rounded-full" />
                        <div className="w-2/3 h-1.5 bg-admin-muted/20 rounded-full" />
                    </div>
                    <div className="flex-1 flex gap-2 overflow-hidden">
                        {[1, 2, 3].map(i => (
                            <div key={i} className={cn('flex-shrink-0 w-24 aspect-video rounded-lg', block)} />
                        ))}
                    </div>
                </div>
            );
        case 'POSTER_ROW':
        default:
            return (
                <div className="flex gap-2 overflow-hidden">
                    {[1, 2, 3, 4, 5].map(i => (
                        <div key={i} className={cn('flex-shrink-0 w-14 aspect-[2/3] rounded-lg', block)} />
                    ))}
                </div>
            );
    }
}

export function CuratedListManagementClient() {
    const [lists, setLists] = useState<AdminCuratedList[]>([]);
    const [initialLists, setInitialLists] = useState<AdminCuratedList[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingList, setEditingList] = useState<AdminCuratedList | null>(null);
    const [viewMode, setViewMode] = useState<'list' | 'preview'>('preview');

    const fetchLists = async () => {
        try {
            setIsLoading(true);
            const response = await apiClient.request<AdminCuratedList[]>('/curated-lists/admin');
            if (response.success && response.data) {
                const sortedData = [...response.data].sort((a, b) => a.order - b.order);
                setLists(sortedData);
                setInitialLists(JSON.parse(JSON.stringify(sortedData)));
            }
        } catch (error) {
            console.error('Failed to fetch lists:', error);
            toast.error('Không thể tải danh sách');
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchLists();
    }, []);

    const hasOrderChanged = JSON.stringify(lists.map(l => l.id)) !== JSON.stringify(initialLists.map(l => l.id));

    const handleSaveOrder = async () => {
        setIsSaving(true);
        try {
            const updates = lists.map((l, index) => ({ id: l.id, order: index }));
            const response = await apiClient.request('/curated-lists/reorder', {
                method: 'PUT',
                body: JSON.stringify({ updates })
            });

            if (response.success) {
                toast.success('Đã lưu bố cục trang chủ mới');
                setInitialLists(JSON.parse(JSON.stringify(lists)));
            } else {
                toast.error('Lỗi khi lưu: ' + response.error);
            }
        } catch (error) {
            toast.error('Lỗi kết nối máy chủ');
        } finally {
            setIsSaving(false);
        }
    };

    const handleAdd = () => {
        setEditingList(null);
        setIsModalOpen(true);
    };

    const handleEdit = (list: AdminCuratedList) => {
        setEditingList(list);
        setIsModalOpen(true);
    };

    const handleDelete = async (id: string) => {    
        if (!confirm('Bạn có chắc chắn muốn xóa danh sách này?')) return;

        try {
            const response = await apiClient.request(`/curated-lists/${id}`, { method: 'DELETE' });
            if (response.success) {
                toast.success('Xóa thành công');
                setLists(prev => prev.filter(l => l.id !== id));
                setInitialLists(prev => prev.filter(l => l.id !== id));
            }
        } catch (error) {
            toast.error('Lỗi khi xóa');
        }
    };

    const handleReorder = (newOrder: AdminCuratedList[]) => {
        // PREVENT DATA LOSS: If we are searching, do not allow reordering
        // Reordering a filtered list would overwrite the entire lists state with only the visible items
        if (searchTerm) {
            toast.error('Vui lòng xóa tìm kiếm trước khi sắp xếp lại vị trí');
            return;
        }
        setLists(newOrder);
    };

    const filteredLists = lists.filter(l => 
        (l.title?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
        (l.key?.toLowerCase() || '').includes(searchTerm.toLowerCase())
    );

    const segment = (active: boolean) => cn(
        'h-8 inline-flex items-center gap-2 px-3 rounded-md text-sm transition-colors duration-150 ease-admin',
        active ? 'bg-admin-raised text-admin-text shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]' : 'text-admin-muted hover:text-admin-text'
    );

    return (
        <div className="space-y-6 pb-20">
            <AdminPageHeader
                title="Bố cục trang chủ"
                description="Sắp xếp thứ tự các mục và chọn phim hiển thị trên trang chủ."
                actions={
                    <div className="flex items-center gap-1 p-1 bg-admin-card border border-admin-line rounded-lg">
                        <button onClick={() => setViewMode('preview')} className={segment(viewMode === 'preview')}>
                            <Eye className="w-4 h-4" strokeWidth={1.5} />
                            <span>Xem trước</span>
                        </button>
                        <button onClick={() => setViewMode('list')} className={segment(viewMode === 'list')}>
                            <List className="w-4 h-4" strokeWidth={1.5} />
                            <span>Danh sách</span>
                        </button>
                    </div>
                }
            />

            {/* Actions Bar */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 sticky top-4 z-30 bg-admin-page p-3 rounded-xl border border-admin-line">
                <div className="relative flex-1 w-full max-w-md">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-admin-muted pointer-events-none" strokeWidth={1.5} />
                    <input
                        type="text"
                        placeholder="Tìm mục"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className={cn(adminField.input, 'pl-9')}
                    />
                </div>
                <div className="flex items-center gap-2 w-full sm:w-auto">
                    {hasOrderChanged && (
                        <button onClick={handleSaveOrder} disabled={isSaving} className={adminButton.secondary}>
                            {isSaving ? <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.5} /> : <Save className="w-4 h-4" strokeWidth={1.5} />}
                            <span>Lưu thứ tự</span>
                        </button>
                    )}
                    <a href="/" target="_blank" className={cn(adminButton.ghost, 'flex-1 sm:flex-none')}>
                        <Monitor className="w-4 h-4" strokeWidth={1.5} />
                        <span>Xem trang chủ</span>
                    </a>
                    <button onClick={handleAdd} className={cn(adminButton.primary, 'flex-1 sm:flex-none')}>
                        <Plus className="w-4 h-4" strokeWidth={1.5} />
                        <span>Thêm mục</span>
                    </button>
                </div>
            </div>

            {/* Homepage canvas */}
            <div className={cn(
                viewMode === 'preview'
                    ? cn(adminSurface.panel, 'p-4 sm:p-6 min-h-[600px]')
                    : 'space-y-2'
            )}>
                {viewMode === 'preview' && (
                    <p className="mb-4 px-2 flex items-center gap-2 text-sm text-admin-muted select-none">
                        <GripVertical className="w-4 h-4" strokeWidth={1.5} />
                        Kéo thả để đổi vị trí trên trang chủ
                    </p>
                )}

                {isLoading ? (
                    <div className="py-32 flex items-center justify-center gap-2 text-sm text-admin-muted">
                        <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.5} />
                        <span>Đang tải bố cục</span>
                    </div>
                ) : filteredLists.length === 0 ? (
                    <AdminEmpty
                        title="Chưa có mục nào"
                        description="Thêm mục đầu tiên để bắt đầu sắp xếp trang chủ."
                        action={
                            <button onClick={handleAdd} className={adminButton.secondary}>
                                <Plus className="w-4 h-4" strokeWidth={1.5} />
                                <span>Thêm mục</span>
                            </button>
                        }
                    />
                ) : (
                    <Reorder.Group
                        axis="y"
                        values={filteredLists}
                        onReorder={handleReorder}
                        className="space-y-2"
                    >
                        {filteredLists.map((list) => (
                            <Reorder.Item
                                key={list.id}
                                value={list}
                                drag={!searchTerm ? "y" : false}
                                className="relative group outline-none"
                            >
                                <div className={cn(
                                    'relative transition-colors duration-150 ease-admin',
                                    viewMode === 'preview'
                                        ? 'p-4 rounded-xl border border-transparent hover:border-admin-line hover:bg-admin-raised/40 cursor-grab active:cursor-grabbing'
                                        : cn(adminSurface.panel, 'rounded-xl px-4 py-3 flex items-center justify-between gap-4 hover:border-admin-secondary/20')
                                )}>
                                    {/* Action Buttons Overlay for Preview Mode */}
                                    {viewMode === 'preview' && (
                                        <div className="absolute top-3 right-3 flex items-center gap-1 p-1 bg-admin-card border border-admin-line rounded-lg opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity duration-150 ease-admin z-10">
                                            <button onClick={() => handleEdit(list)} className={cn(adminButton.icon, 'w-8 h-8')} title="Sửa cấu hình" aria-label="Sửa cấu hình">
                                                <Edit2 className="w-4 h-4" strokeWidth={1.5} />
                                            </button>
                                            <button onClick={() => handleDelete(list.id)} className={cn(adminButton.icon, 'w-8 h-8 hover:text-admin-negative')} title="Xóa mục" aria-label="Xóa mục">
                                                <Trash2 className="w-4 h-4" strokeWidth={1.5} />
                                            </button>
                                            <Link
                                                href={`/admin/curated/${list.key}`}
                                                className={cn(adminButton.icon, 'w-8 h-8')}
                                                title="Quản lý phim"
                                                aria-label="Quản lý phim"
                                            >
                                                <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
                                            </Link>
                                        </div>
                                    )}

                                    {/* Content Rendering */}
                                    {viewMode === 'preview' ? (
                                        <div className="space-y-3">
                                            <div className="flex items-center gap-3 pr-32 min-w-0">
                                                <GripVertical className="w-4 h-4 text-admin-muted shrink-0" strokeWidth={1.5} />
                                                <h3 className="text-sm font-medium text-admin-text truncate">{list.title}</h3>
                                                {!list.isActive && <StatusLabel tone="neutral">Đã ẩn</StatusLabel>}
                                                <span className="ml-auto font-admin-mono text-xs text-admin-muted shrink-0">{list.layoutType}</span>
                                            </div>
                                            <LayoutPreview type={list.layoutType} />
                                        </div>
                                    ) : (
                                        <>
                                            <div className="flex items-center gap-3 min-w-0">
                                                <GripVertical className="w-4 h-4 text-admin-muted cursor-grab active:cursor-grabbing shrink-0" strokeWidth={1.5} />
                                                <div className="min-w-0">
                                                    <h3 className="text-sm font-medium text-admin-text flex items-center gap-3">
                                                        <span className="truncate">{list.title}</span>
                                                        {!list.isActive && <StatusLabel tone="neutral">Đã ẩn</StatusLabel>}
                                                    </h3>
                                                    <p className="mt-1 flex items-center gap-2 font-admin-mono text-xs text-admin-muted">
                                                        <span>{list.key}</span>
                                                        <span aria-hidden>·</span>
                                                        <span>{list.layoutType}</span>
                                                    </p>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-1 shrink-0">
                                                <button onClick={() => handleEdit(list)} className={adminButton.icon} aria-label="Sửa cấu hình">
                                                    <Edit2 className="w-4 h-4" strokeWidth={1.5} />
                                                </button>
                                                <button onClick={() => handleDelete(list.id)} className={cn(adminButton.icon, 'hover:text-admin-negative')} aria-label="Xóa mục">
                                                    <Trash2 className="w-4 h-4" strokeWidth={1.5} />
                                                </button>
                                                <Link
                                                    href={`/admin/curated/${list.key}?title=${encodeURIComponent(list.title)}`}
                                                    className={cn(adminButton.secondary, adminButton.sm, 'ml-2')}
                                                >
                                                    <span>Quản lý phim</span>
                                                    <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
                                                </Link>
                                            </div>
                                        </>
                                    )}
                                </div>
                            </Reorder.Item>
                        ))}
                    </Reorder.Group>
                )}
            </div>

            <CuratedListFormModal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                list={editingList}
                onSuccess={() => {
                    setIsModalOpen(false);
                    fetchLists();
                }}
            />
        </div>
    );
}
