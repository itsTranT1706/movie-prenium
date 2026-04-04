'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence, Reorder } from 'framer-motion';
import { Plus, Search, Loader2, RefreshCw, AlertCircle, List, Edit2, Trash2, ArrowRight, Layout } from 'lucide-react';
import { apiClient } from '@/shared/lib/api';
import { toast } from 'sonner';
import { cn } from '@/shared/lib/utils';
import Link from 'next/link';
import { CuratedListFormModal } from './curated-list-form-modal';

export interface AdminCuratedList {
    id: string;
    key: string;
    title: string;
    layoutType: 'HERO_BANNER' | 'BACKDROP_ROW' | 'POSTER_ROW';
    isActive: boolean;
    order: number;
    description?: string;
}

export function CuratedListManagementClient() {
    const [lists, setLists] = useState<AdminCuratedList[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isError, setIsError] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingList, setEditingList] = useState<AdminCuratedList | null>(null);

    const fetchLists = async () => {
        try {
            setIsLoading(true);
            setIsError(false);
            const response = await apiClient.request<AdminCuratedList[]>('/curated-lists/admin');
            if (response.success && response.data) {
                setLists(response.data);
            } else {
                setIsError(true);
            }
        } catch (error) {
            console.error('Failed to fetch lists:', error);
            setIsError(true);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchLists();
    }, []);

    const handleAdd = () => {
        setEditingList(null);
        setIsModalOpen(true);
    };

    const handleEdit = (list: AdminCuratedList) => {
        setEditingList(list);
        setIsModalOpen(true);
    };

    const handleDelete = async (id: string) => {
        if (!confirm('Bạn có chắc chắn muốn xóa danh sách này? Tất cả phim trong danh sách cũng sẽ bị xóa.')) return;

        try {
            const response = await apiClient.request(`/curated-lists/${id}`, { method: 'DELETE' });
            if (response.success) {
                toast.success('Xóa thành công');
                setLists(prev => prev.filter(l => l.id !== id));
            } else {
                toast.error('Xóa thất bại');
            }
        } catch (error) {
            toast.error('Lỗi khi xóa');
        }
    };

    const handleReorder = async (newOrder: AdminCuratedList[]) => {
        setLists(newOrder);
        try {
            const updates = newOrder.map((l, index) => ({ id: l.id, order: index }));
            await apiClient.request('/curated-lists/reorder', {
                method: 'PUT',
                body: JSON.stringify({ updates })
            });
        } catch (error) {
            toast.error('Lỗi khi lưu thứ tự');
            fetchLists();
        }
    };

    const filteredLists = lists.filter(l => 
        (l.title?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
        (l.key?.toLowerCase() || '').includes(searchTerm.toLowerCase())
    );

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row gap-4 items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-white">Quản lý Danh sách phim</h1>
                    <p className="text-zinc-500 text-sm">Tạo và cấu hình các khu vực hiển thị phim trên trang chủ.</p>
                </div>
                <div className="flex items-center gap-3 w-full sm:w-auto">
                    <div className="relative flex-1 sm:w-64">
                         <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                         <input 
                            type="text" 
                            placeholder="Tìm danh sách..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full bg-[#121214] border border-white/5 rounded-xl py-2 pl-9 pr-4 text-sm focus:outline-none focus:ring-1 focus:ring-[#e50914]/50 text-white"
                        />
                    </div>
                    <button onClick={handleAdd} className="flex items-center gap-2 px-6 py-2 bg-[#e50914] text-white font-bold text-sm rounded-xl transition-all shadow-lg active:scale-[0.98]">
                        <Plus className="w-5 h-5" />
                        <span>Tạo danh sách</span>
                    </button>
                </div>
            </div>

            {isLoading ? (
                <div className="py-24 flex flex-col items-center justify-center gap-4 text-zinc-500">
                    <Loader2 className="w-10 h-10 animate-spin text-[#e50914]" />
                    <p>Đang tải dữ liệu...</p>
                </div>
            ) : filteredLists.length === 0 ? (
                <div className="py-24 flex flex-col items-center justify-center gap-4 border-2 border-dashed border-white/5 rounded-3xl">
                    <List className="w-12 h-12 text-zinc-800" />
                    <p className="text-zinc-500">Chưa có danh sách nào được tạo.</p>
                </div>
            ) : (
                <Reorder.Group axis="y" values={filteredLists} onReorder={handleReorder} className="space-y-3">
                    {filteredLists.map((list) => (
                        <Reorder.Item key={list.id} value={list}>
                            <div className="group bg-[#121214] border border-white/5 rounded-2xl p-4 flex items-center justify-between hover:border-white/10 transition-all">
                                <div className="flex items-center gap-4">
                                    <div className="p-3 bg-white/5 rounded-xl text-zinc-400 group-hover:text-[#e50914] transition-colors">
                                        <Layout className="w-6 h-6" />
                                    </div>
                                    <div>
                                        <h3 className="font-bold text-white flex items-center gap-2">
                                            {list.title}
                                            {!list.isActive && <span className="text-[10px] px-2 py-0.5 bg-zinc-800 text-zinc-500 rounded-full font-medium">ẨN</span>}
                                        </h3>
                                        <div className="flex items-center gap-4 mt-1">
                                            <span className="text-[10px] uppercase tracking-wider text-zinc-500 font-bold">{list.key}</span>
                                            <span className="w-1 h-1 bg-zinc-700 rounded-full" />
                                            <span className="text-[10px] uppercase tracking-wider text-zinc-500 font-bold">{list.layoutType}</span>
                                        </div>
                                    </div>
                                </div>
                                <div className="flex items-center gap-2">
                                    <button onClick={() => handleEdit(list)} className="p-2 hover:bg-white/5 rounded-lg text-zinc-400 hover:text-white transition-all">
                                        <Edit2 className="w-4 h-4" />
                                    </button>
                                    <button onClick={() => handleDelete(list.id)} className="p-2 hover:bg-white/5 rounded-lg text-zinc-400 hover:text-red-500 transition-all">
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                    <div className="w-px h-6 bg-white/5 mx-2" />
                                    <Link 
                                        href={`/admin/curated/${list.key}?title=${encodeURIComponent(list.title)}`}
                                        className="flex items-center gap-2 px-4 py-2 bg-white/5 hover:bg-white/10 text-white text-xs font-bold rounded-lg transition-all"
                                    >
                                        <span>Quản lý phim</span>
                                        <ArrowRight className="w-3 h-3" />
                                    </Link>
                                </div>
                            </div>
                        </Reorder.Item>
                    ))}
                </Reorder.Group>
            )}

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
