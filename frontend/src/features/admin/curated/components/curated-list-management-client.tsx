'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence, Reorder } from 'framer-motion';
import { 
    Plus, Search, Loader2, List, Edit2, Trash2, 
    ArrowRight, Layout, GripVertical, Eye, 
    Monitor, Smartphone, Save,
    LayoutTemplate, Sparkles, Move
} from 'lucide-react';
import { apiClient } from '@/shared/lib/api';
import { toast } from 'sonner';
import { cn } from '@/shared/lib/utils';
import Link from 'next/link';
import { CuratedListFormModal } from './curated-list-form-modal';

export interface AdminCuratedList {
    id: string;
    key: string;
    title: string;
    layoutType: string;
    isActive: boolean;
    order: number;
    description?: string;
}

/**
 * Visual Mini Preview for each Layout Type
 */
function LayoutPreview({ type }: { type: string }) {
    switch (type) {
        case 'HERO_BANNER':
            return (
                <div className="w-full aspect-[21/9] bg-white/5 rounded-xl border border-white/10 p-3 flex flex-col justify-end gap-2 overflow-hidden relative group-hover:bg-white/[0.08] transition-colors">
                    <div className="absolute top-3 right-3 w-6 h-6 rounded-full bg-[#e50914]/20 flex items-center justify-center">
                        <Sparkles className="w-3 h-3 text-[#e50914]" />
                    </div>
                    <div className="w-1/2 h-2.5 bg-white/20 rounded shadow-sm" />
                    <div className="w-1/3 h-2 bg-white/10 rounded shadow-sm" />
                    <div className="flex gap-2 mt-1">
                        <div className="w-12 h-4 bg-[#e50914] rounded shadow-lg" />
                        <div className="w-12 h-4 bg-white/10 rounded" />
                    </div>
                </div>
            );
        case 'BACKDROP_ROW':
            return (
                <div className="w-full py-1 space-y-2">
                    <div className="flex gap-2 overflow-hidden">
                        {[1, 2, 3].map(i => (
                            <div key={i} className="flex-shrink-0 w-28 aspect-video bg-white/5 rounded-lg border border-white/5 relative overflow-hidden group-hover:border-white/20 transition-all shadow-md">
                                <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                                <div className="absolute bottom-2 left-2 w-12 h-1.5 bg-white/30 rounded-full" />
                            </div>
                        ))}
                    </div>
                </div>
            );
        case 'TOP_10':
            return (
                <div className="w-full py-1">
                    <div className="flex gap-3 overflow-hidden items-end pl-2">
                        {[1, 2, 3].map(i => (
                            <div key={i} className="flex-shrink-0 w-12 aspect-[2/3] bg-white/5 rounded-lg border border-white/5 relative shadow-md">
                                <span className="absolute -bottom-2 -left-2 text-xl font-black text-white/20 italic select-none">{i}</span>
                            </div>
                        ))}
                    </div>
                </div>
            );
        case 'UPCOMING':
            return (
                <div className="w-full py-1">
                    <div className="flex gap-2 overflow-hidden">
                        {[1, 2, 3].map(i => (
                            <div key={i} className="flex-shrink-0 w-24 aspect-[16/10] bg-white/5 rounded-lg border border-white/5 relative overflow-hidden shadow-md">
                                <div className="absolute top-1 left-1 px-1 py-0.5 bg-[#e50914] rounded-[2px]">
                                    <div className="w-4 h-1 bg-white/80 rounded-full" />
                                </div>
                                <div className="absolute bottom-2 left-2 w-10 h-1.5 bg-white/20 rounded-full" />
                            </div>
                        ))}
                    </div>
                </div>
            );
        case 'ANIME':
            return (
                <div className="w-full aspect-[21/9] bg-white/5 rounded-xl border border-white/10 p-3 flex gap-3 overflow-hidden group-hover:bg-white/[0.08] transition-colors shadow-lg">
                    <div className="flex-1 h-full bg-white/10 rounded-lg relative overflow-hidden">
                         <div className="absolute inset-0 bg-gradient-to-r from-black/40 to-transparent" />
                         <div className="absolute bottom-3 left-3 w-16 h-2.5 bg-white/30 rounded-full shadow-sm" />
                    </div>
                    <div className="w-12 h-full space-y-2">
                        {[1, 2, 3].map(i => <div key={i} className="w-full h-4 bg-white/5 rounded shadow-sm" />)}
                    </div>
                </div>
            );
        case 'COUNTRY_ROW':
            return (
                <div className="w-full py-1 flex gap-4 items-center">
                    <div className="w-16 flex flex-col gap-1.5 flex-shrink-0">
                        <div className="w-full h-2 bg-white/30 rounded-full shadow-sm" />
                        <div className="w-2/3 h-1.5 bg-white/10 rounded-full" />
                    </div>
                    <div className="flex-1 flex gap-2 overflow-hidden">
                        {[1, 2, 3].map(i => (
                            <div key={i} className="flex-shrink-0 w-24 aspect-video bg-white/5 rounded-lg border border-white/5 shadow-md" />
                        ))}
                    </div>
                </div>
            );
        case 'POSTER_ROW':
        default:
            return (
                <div className="w-full py-1">
                    <div className="flex gap-2 overflow-hidden">
                        {[1, 2, 3, 4, 5].map(i => (
                            <div key={i} className="flex-shrink-0 w-14 aspect-[2/3] bg-white/5 rounded-lg border border-white/5 shadow-md group-hover:scale-105 transition-transform" />
                        ))}
                    </div>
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

    return (
        <div className="space-y-8 max-w-6xl mx-auto px-4 pb-20">
            {/* Page Header */}
            <div className="flex flex-col lg:flex-row gap-6 items-center justify-between">
                <div>
                    <h1 className="text-3xl font-black text-white tracking-tight flex items-center gap-3">
                        <LayoutTemplate className="w-8 h-8 text-[#e50914]" />
                        Thiết kế Trang chủ
                    </h1>
                    <p className="text-zinc-500 mt-1 font-medium">Sắp xếp bố cục và quản lý nội dung hiển thị trên trang chủ.</p>
                </div>
                
                <div className="flex items-center gap-2 p-1.5 bg-white/5 rounded-2xl border border-white/5 shadow-inner">
                    <button 
                        onClick={() => setViewMode('preview')}
                        className={cn(
                            "flex items-center gap-2 px-6 py-2 text-xs font-bold rounded-xl transition-all",
                            viewMode === 'preview' 
                                ? "bg-white/10 text-white shadow-[0_0_15px_rgba(255,255,255,0.05)] ring-1 ring-white/10" 
                                : "text-zinc-500 hover:text-zinc-300"
                        )}
                    >
                        <Eye className="w-4 h-4" />
                        <span>Homepage Preview</span>
                    </button>
                    <button 
                        onClick={() => setViewMode('list')}
                        className={cn(
                            "flex items-center gap-2 px-6 py-2 text-xs font-bold rounded-xl transition-all",
                            viewMode === 'list' 
                                ? "bg-white/10 text-white shadow-[0_0_15px_rgba(255,255,255,0.05)] ring-1 ring-white/10" 
                                : "text-zinc-500 hover:text-zinc-300"
                        )}
                    >
                        <List className="w-4 h-4" />
                        <span>Dạng Danh sách</span>
                    </button>
                </div>
            </div>

            {/* Actions Bar */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 sticky top-4 z-40 bg-[#0a0a0a]/80 backdrop-blur-xl p-4 rounded-2xl border border-white/5 shadow-2xl">
                <div className="relative flex-1 w-full max-w-md">
                     <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                     <input 
                        type="text" 
                        placeholder="Tìm kiếm section..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full bg-white/5 border border-white/5 rounded-xl py-3 pl-11 pr-4 text-sm focus:outline-none focus:ring-1 focus:ring-[#e50914]/50 text-white transition-all"
                    />
                </div>
                <div className="flex items-center gap-3 w-full sm:w-auto">
                    {hasOrderChanged && (
                        <button 
                            onClick={handleSaveOrder} 
                            disabled={isSaving}
                            className="flex items-center gap-2 px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm rounded-xl transition-all shadow-lg animate-bounce-subtle"
                        >
                            {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                            <span>Lưu bố cục</span>
                        </button>
                    )}
                    <a href="/" target="_blank" className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-6 py-3 bg-white/5 hover:bg-white/10 text-white text-sm font-bold rounded-xl transition-all border border-white/5 active:scale-[0.98]">
                        <Monitor className="w-4 h-4" />
                        <span>Xem kết quả</span>
                    </a>
                    <button onClick={handleAdd} className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-8 py-3 bg-[#e50914] text-white font-bold text-sm rounded-xl transition-all shadow-[0_4px_20px_rgba(229,9,20,0.3)] hover:shadow-[0_4px_25px_rgba(229,9,20,0.5)] active:scale-[0.98]">
                        <Plus className="w-5 h-5" />
                        <span>Thêm Section</span>
                    </button>
                </div>
            </div>

            {/* Mini Homepage Preview Canvas */}
            <div className={cn(
                "relative transition-all duration-500",
                viewMode === 'preview' 
                    ? "bg-[#0a0a0a] rounded-[3rem] border-[12px] border-[#1a1a1e] p-10 min-h-[800px] shadow-[0_0_100px_rgba(0,0,0,0.5)]"
                    : "space-y-4"
            )}>
                {viewMode === 'preview' && (
                    <>
                        <div className="absolute -top-6 left-1/2 -translate-x-1/2 px-6 py-2 bg-[#1a1a1e] rounded-2xl text-[10px] font-black text-zinc-400 flex items-center gap-3 border border-white/10 shadow-xl select-none z-10">
                            <Move className="w-4 h-4 text-[#e50914] animate-pulse" />
                            <span className="uppercase tracking-widest">KÉO THẢ ĐỂ THAY ĐỔI VỊ TRÍ TRÊN WEB</span>
                        </div>
                        <div className="absolute top-0 inset-x-0 h-40 bg-gradient-to-b from-[#e50914]/5 to-transparent pointer-events-none rounded-t-[2.5rem]" />
                    </>
                )}

                {isLoading ? (
                    <div className="py-40 flex flex-col items-center justify-center gap-4 text-zinc-500">
                        <Loader2 className="w-12 h-12 animate-spin text-[#e50914]" />
                        <p className="font-bold tracking-tight">Đang tải kiến trúc Trang chủ...</p>
                    </div>
                ) : filteredLists.length === 0 ? (
                    <div className="py-40 flex flex-col items-center justify-center gap-6 border-2 border-dashed border-white/5 rounded-[2.5rem]">
                        <div className="p-6 bg-white/5 rounded-full">
                            <Monitor className="w-12 h-12 text-zinc-800" />
                        </div>
                        <p className="text-zinc-500 font-medium">Chưa có khu vực nội dung nào được thiết lập.</p>
                        <button onClick={handleAdd} className="text-[#e50914] font-bold text-sm hover:underline underline-offset-4">Bắt đầu thiết kế ngay</button>
                    </div>
                ) : (
                    <Reorder.Group 
                        axis="y" 
                        values={filteredLists} 
                        onReorder={handleReorder} 
                        className={cn(viewMode === 'preview' ? "space-y-12" : "space-y-3")}
                    >
                        {filteredLists.map((list) => (
                            <Reorder.Item 
                                key={list.id} 
                                value={list} 
                                drag={!searchTerm ? "y" : false}
                                className="relative group outline-none"
                            >
                                <div className={cn(
                                    "relative transition-all duration-300",
                                    viewMode === 'preview' 
                                        ? "p-6 rounded-[2rem] hover:bg-white/[0.03] cursor-grab active:cursor-grabbing border border-transparent hover:border-white/5"
                                        : "bg-[#121214] border border-white/5 rounded-2xl p-5 flex items-center justify-between hover:border-white/10"
                                )}>
                                    {/* Action Buttons Overlay for Preview Mode */}
                                    {viewMode === 'preview' && (
                                        <div className="absolute -top-3 -right-3 flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-all z-50 transform translate-y-2 group-hover:translate-y-0">
                                            <div className="flex bg-[#1a1a1e] border border-white/10 rounded-2xl p-1.5 shadow-2xl backdrop-blur-xl">
                                                <button onClick={() => handleEdit(list)} className="p-3 text-zinc-400 hover:text-white hover:bg-white/5 rounded-xl transition-all tooltip" title="Sửa cấu hình">
                                                    <Edit2 className="w-4 h-4" />
                                                </button>
                                                <div className="w-px h-6 bg-white/10 my-auto" />
                                                <button onClick={() => handleDelete(list.id)} className="p-3 text-zinc-400 hover:text-red-500 hover:bg-red-500/10 rounded-xl transition-all" title="Xóa section">
                                                    <Trash2 className="w-4 h-4" />
                                                </button>
                                                <div className="w-px h-6 bg-white/10 my-auto" />
                                                <Link 
                                                    href={`/admin/curated/${list.key}`}
                                                    className="p-3 text-zinc-400 hover:text-[#e50914] hover:bg-[#e50914]/10 rounded-xl transition-all"
                                                    title="Quản lý phim"
                                                >
                                                    <ArrowRight className="w-4 h-4" />
                                                </Link>
                                            </div>
                                        </div>
                                    )}

                                    {/* Content Rendering */}
                                    {viewMode === 'preview' ? (
                                        <div className="space-y-4">
                                            <div className="flex items-center justify-between px-2">
                                                <div className="flex items-center gap-3">
                                                    <div className="w-2 h-2 rounded-full bg-[#e50914] shadow-[0_0_10px_#e50914]" />
                                                    <h3 className="text-sm font-black text-white uppercase tracking-[0.2em]">{list.title}</h3>
                                                    {!list.isActive && <span className="text-[10px] px-2 py-0.5 bg-red-500/10 text-red-500 rounded-lg uppercase font-bold border border-red-500/20">Đã ẩn</span>}
                                                </div>
                                                <div className="flex items-center gap-3">
                                                    <span className="text-[10px] font-bold text-zinc-600 tracking-widest uppercase">{list.layoutType}</span>
                                                    <GripVertical className="w-5 h-5 text-zinc-800 group-hover:text-zinc-600 transition-colors" />
                                                </div>
                                            </div>
                                            <LayoutPreview type={list.layoutType} />
                                        </div>
                                    ) : (
                                        <>
                                            <div className="flex items-center gap-5">
                                                <div className="p-4 bg-white/5 rounded-2xl text-zinc-400 group-hover:text-[#e50914] transition-colors shadow-inner">
                                                    <GripVertical className="w-6 h-6 cursor-grab active:cursor-grabbing" />
                                                </div>
                                                <div>
                                                    <h3 className="font-bold text-white flex items-center gap-3 text-base">
                                                        {list.title}
                                                        {!list.isActive && <span className="text-[10px] px-2 py-0.5 bg-zinc-900 text-zinc-600 rounded-lg font-bold border border-white/5">ẨN</span>}
                                                    </h3>
                                                    <div className="flex items-center gap-4 mt-1.5">
                                                        <span className="text-xs font-mono text-zinc-500">ID: {list.key}</span>
                                                        <span className="w-1 h-1 bg-zinc-800 rounded-full" />
                                                        <span className="text-xs font-bold text-zinc-600 uppercase tracking-wider">{list.layoutType}</span>
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <button onClick={() => handleEdit(list)} className="p-3 hover:bg-white/5 rounded-xl text-zinc-500 hover:text-white transition-all">
                                                    <Edit2 className="w-4.5 h-4.5" />
                                                </button>
                                                <button onClick={() => handleDelete(list.id)} className="p-3 hover:bg-white/5 rounded-xl text-zinc-500 hover:text-red-500 transition-all">
                                                    <Trash2 className="w-4.5 h-4.5" />
                                                </button>
                                                <div className="w-px h-8 bg-white/5 mx-3" />
                                                <Link 
                                                    href={`/admin/curated/${list.key}?title=${encodeURIComponent(list.title)}`}
                                                    className="flex items-center gap-2 px-5 py-2.5 bg-[#e50914]/10 hover:bg-[#e50914] text-[#e50914] hover:text-white text-xs font-black rounded-xl transition-all shadow-sm"
                                                >
                                                    <span>QUẢN LÝ PHIM</span>
                                                    <ArrowRight className="w-3.5 h-3.5" />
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
