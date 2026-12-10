'use client';

import React, { useState, useEffect } from 'react';
import { Reorder } from 'framer-motion';
import {
    Plus, Search, Loader2, List, Edit2, Trash2,
    ArrowRight, GripVertical, Eye,
    Monitor, Save, EllipsisVertical,
} from 'lucide-react';
import { apiClient } from '@/shared/lib/api';
import { toast } from 'sonner';
import { cn } from '@/shared/lib/utils';
import Link from 'next/link';
import { CuratedListFormModal } from './curated-list-form-modal';
import { AdminPageHeader, AdminEmpty } from '@/features/admin/components/admin-ui';
import { Badge } from '@/features/admin/ui/badge';
import { Button } from '@/features/admin/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/features/admin/ui/card';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/features/admin/ui/input-group';
import { Tabs, TabsList, TabsTrigger } from '@/features/admin/ui/tabs';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuGroup,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/features/admin/ui/dropdown-menu';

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
const block = 'bg-ad-muted/60 ring-1 ring-ad-foreground/5';

/**
 * Visual Mini Preview for each Layout Type
 */
function LayoutPreview({ type }: { type: string }) {
    switch (type) {
        case 'HERO_BANNER':
            return (
                <div className={cn('w-full aspect-[21/9] rounded-lg p-3 flex flex-col justify-end gap-2 overflow-hidden', block)}>
                    <div className="w-1/2 h-2.5 bg-ad-muted-foreground/40 rounded" />
                    <div className="w-1/3 h-2 bg-ad-muted-foreground/20 rounded" />
                    <div className="flex gap-2 mt-1">
                        <div className="w-12 h-4 bg-ad-primary rounded" />
                        <div className="w-12 h-4 bg-ad-muted-foreground/20 rounded" />
                    </div>
                </div>
            );
        case 'BACKDROP_ROW':
            return (
                <div className="flex gap-2 overflow-hidden">
                    {[1, 2, 3].map(i => (
                        <div key={i} className={cn('relative flex-shrink-0 w-28 aspect-video rounded-lg', block)}>
                            <div className="absolute bottom-2 left-2 w-12 h-1.5 bg-ad-muted-foreground/40 rounded-full" />
                        </div>
                    ))}
                </div>
            );
        case 'TOP_10':
            return (
                <div className="flex gap-4 overflow-hidden items-end pl-2">
                    {[1, 2, 3].map(i => (
                        <div key={i} className={cn('relative flex-shrink-0 w-12 aspect-[2/3] rounded-lg', block)}>
                            <span className="absolute -bottom-2 -left-2 font-admin-mono text-lg text-ad-muted-foreground select-none">{i}</span>
                        </div>
                    ))}
                </div>
            );
        case 'UPCOMING':
            return (
                <div className="flex gap-2 overflow-hidden">
                    {[1, 2, 3].map(i => (
                        <div key={i} className={cn('relative flex-shrink-0 w-24 aspect-[16/10] rounded-lg', block)}>
                            <div className="absolute top-1.5 left-1.5 w-5 h-1.5 bg-ad-primary rounded-full" />
                            <div className="absolute bottom-2 left-2 w-10 h-1.5 bg-ad-muted-foreground/30 rounded-full" />
                        </div>
                    ))}
                </div>
            );
        case 'ANIME':
            return (
                <div className={cn('w-full aspect-[21/9] rounded-lg p-3 flex gap-3 overflow-hidden', block)}>
                    <div className="relative flex-1 h-full bg-ad-muted-foreground/10 rounded-md">
                        <div className="absolute bottom-3 left-3 w-16 h-2.5 bg-ad-muted-foreground/40 rounded-full" />
                    </div>
                    <div className="w-12 h-full space-y-2">
                        {[1, 2, 3].map(i => <div key={i} className="w-full h-4 bg-ad-muted-foreground/10 rounded" />)}
                    </div>
                </div>
            );
        case 'COUNTRY_ROW':
            return (
                <div className="flex gap-4 items-center">
                    <div className="w-16 flex flex-col gap-1.5 flex-shrink-0">
                        <div className="w-full h-2 bg-ad-muted-foreground/40 rounded-full" />
                        <div className="w-2/3 h-1.5 bg-ad-muted-foreground/20 rounded-full" />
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

const LAYOUT_LABELS: Record<string, string> = {
    POSTER_ROW: 'Hàng poster dọc',
    BACKDROP_ROW: 'Hàng backdrop ngang',
    TOP_10: 'Top 10 xếp hạng',
    UPCOMING: 'Phim sắp chiếu',
    ANIME: 'Anime nổi bật',
    COUNTRY_ROW: 'Phim theo quốc gia',
    WIDE_CARD: 'Series và hoạt hình',
    HERO_BANNER: 'Banner lớn',
};

/** Row action menu: edit, delete and (optionally) manage movies. */
function RowActions({
    list,
    onEdit,
    onDelete,
    manageHref,
}: {
    list: AdminCuratedList;
    onEdit: (list: AdminCuratedList) => void;
    onDelete: (id: string) => void;
    manageHref?: string;
}) {
    return (
        <DropdownMenu>
            <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" aria-label="Thao tác" />}>
                <EllipsisVertical />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-44">
                <DropdownMenuGroup>
                    {manageHref && (
                        <DropdownMenuItem render={<Link href={manageHref} />}>
                            <ArrowRight />
                            Quản lý phim
                        </DropdownMenuItem>
                    )}
                    <DropdownMenuItem onClick={() => onEdit(list)}>
                        <Edit2 />
                        Sửa cấu hình
                    </DropdownMenuItem>
                </DropdownMenuGroup>
                <DropdownMenuSeparator />
                <DropdownMenuGroup>
                    <DropdownMenuItem variant="destructive" onClick={() => onDelete(list.id)}>
                        <Trash2 />
                        Xóa mục
                    </DropdownMenuItem>
                </DropdownMenuGroup>
            </DropdownMenuContent>
        </DropdownMenu>
    );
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

    const layoutLabel = (type: string) => LAYOUT_LABELS[type] ?? type;

    return (
        <div className="space-y-6 pb-20">
            <AdminPageHeader
                title="Bố cục trang chủ"
                description="Sắp xếp thứ tự các mục và chọn phim hiển thị trên trang chủ."
                actions={
                    <>
                        <Button variant="outline" nativeButton={false} render={<a href="/" target="_blank" />}>
                            <Monitor />
                            Xem trang chủ
                        </Button>
                        <Button onClick={handleAdd}>
                            <Plus />
                            Thêm mục
                        </Button>
                    </>
                }
            />

            <Card className="py-0">
                {/* Toolbar */}
                <div className="flex flex-col gap-3 border-b px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
                    <InputGroup className="w-full sm:max-w-sm">
                        <InputGroupAddon>
                            <Search />
                        </InputGroupAddon>
                        <InputGroupInput
                            placeholder="Tìm theo tên hoặc mã mục"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </InputGroup>
                    <div className="flex items-center gap-2">
                        {hasOrderChanged && (
                            <Button variant="outline" onClick={handleSaveOrder} disabled={isSaving}>
                                {isSaving ? <Loader2 className="animate-spin" /> : <Save />}
                                Lưu thứ tự
                            </Button>
                        )}
                        <Tabs value={viewMode} onValueChange={(value) => setViewMode(value as 'list' | 'preview')}>
                            <TabsList>
                                <TabsTrigger value="preview">
                                    <Eye />
                                    Xem trước
                                </TabsTrigger>
                                <TabsTrigger value="list">
                                    <List />
                                    Danh sách
                                </TabsTrigger>
                            </TabsList>
                        </Tabs>
                    </div>
                </div>

                <div className="p-4 sm:p-6">
                    <p className="mb-4 flex items-center gap-2 text-sm text-ad-muted-foreground select-none">
                        <GripVertical className="size-4" />
                        Kéo thả để đổi vị trí trên trang chủ
                    </p>

                    {isLoading ? (
                        <div className="flex items-center justify-center gap-2 py-32 text-sm text-ad-muted-foreground">
                            <Loader2 className="size-4 animate-spin" />
                            <span>Đang tải bố cục</span>
                        </div>
                    ) : filteredLists.length === 0 ? (
                        <AdminEmpty
                            title="Chưa có mục nào"
                            description="Thêm mục đầu tiên để bắt đầu sắp xếp trang chủ."
                            action={
                                <Button variant="outline" onClick={handleAdd}>
                                    <Plus />
                                    Thêm mục
                                </Button>
                            }
                        />
                    ) : (
                        <Reorder.Group
                            axis="y"
                            values={filteredLists}
                            onReorder={handleReorder}
                            className={viewMode === 'preview' ? 'space-y-3' : 'space-y-2'}
                        >
                            {filteredLists.map((list) => (
                                <Reorder.Item
                                    key={list.id}
                                    value={list}
                                    drag={!searchTerm ? "y" : false}
                                    className="relative outline-none"
                                >
                                    {viewMode === 'preview' ? (
                                        <Card size="sm" className="cursor-grab bg-ad-background/40 active:cursor-grabbing">
                                            <CardHeader className="flex items-center gap-3">
                                                <GripVertical className="size-4 shrink-0 text-ad-muted-foreground" />
                                                <div className="min-w-0 flex-1">
                                                    <CardTitle className="flex items-center gap-2">
                                                        <span className="truncate">{list.title}</span>
                                                        {!list.isActive && <Badge variant="secondary">Đã ẩn</Badge>}
                                                    </CardTitle>
                                                    <CardDescription className="mt-0.5">{layoutLabel(list.layoutType)}</CardDescription>
                                                </div>
                                                <RowActions list={list} onEdit={handleEdit} onDelete={handleDelete} manageHref={`/admin/curated/${list.key}`} />
                                            </CardHeader>
                                            <CardContent>
                                                <LayoutPreview type={list.layoutType} />
                                            </CardContent>
                                        </Card>
                                    ) : (
                                        <div className="flex items-center justify-between gap-4 rounded-lg border bg-ad-card px-4 py-3 transition-colors hover:bg-ad-muted/40">
                                            <div className="flex min-w-0 items-center gap-3">
                                                <GripVertical className="size-4 shrink-0 cursor-grab text-ad-muted-foreground active:cursor-grabbing" />
                                                <div className="min-w-0">
                                                    <h3 className="flex items-center gap-2 text-sm font-medium text-ad-foreground">
                                                        <span className="truncate">{list.title}</span>
                                                        {!list.isActive && <Badge variant="secondary">Đã ẩn</Badge>}
                                                    </h3>
                                                    <p className="mt-1 flex items-center gap-2 text-xs text-ad-muted-foreground">
                                                        <span className="font-admin-mono">{list.key}</span>
                                                        <span aria-hidden>·</span>
                                                        <span>{layoutLabel(list.layoutType)}</span>
                                                    </p>
                                                </div>
                                            </div>
                                            <div className="flex shrink-0 items-center gap-2">
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    nativeButton={false}
                                                    render={<Link href={`/admin/curated/${list.key}?title=${encodeURIComponent(list.title)}`} />}
                                                >
                                                    Quản lý phim
                                                    <ArrowRight />
                                                </Button>
                                                <RowActions list={list} onEdit={handleEdit} onDelete={handleDelete} />
                                            </div>
                                        </div>
                                    )}
                                </Reorder.Item>
                            ))}
                        </Reorder.Group>
                    )}
                </div>
            </Card>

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
