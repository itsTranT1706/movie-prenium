'use client';

import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Plus, Globe, Lock, Edit2, Trash2, Eye, Loader2, ClipboardCheck } from 'lucide-react';
import { apiClient } from '@/shared/lib/api/client';
import { WatchlistDetailModal } from './WatchlistDetailModal';
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from '@/shared/components/ui/pagination';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/shared/components/ui/dialog';

export function WatchlistSection() {
    const queryClient = useQueryClient();
    const [page, setPage] = useState(1);
    const limit = 6; // Show 6 lists per page

    const [selectedListId, setSelectedListId] = useState<string | null>(null);
    const [isCreateOpen, setIsCreateOpen] = useState(false);
    const [isEditOpen, setIsEditOpen] = useState(false);
    const [deleteConfirmList, setDeleteConfirmList] = useState<{ id: string; name: string } | null>(null);

    // Form states
    const [editListId, setEditListId] = useState('');
    const [listName, setListName] = useState('');
    const [listDesc, setListDesc] = useState('');
    const [listPublic, setListPublic] = useState(false);

    // Fetch user's watchlists
    const { data: watchlistsData, isLoading } = useQuery({
        queryKey: ['watchlists', page],
        queryFn: () => apiClient.getWatchlists(page, limit),
    });

    const watchlists = watchlistsData?.data?.watchlists || [];
    const totalCount = watchlistsData?.data?.totalCount || 0;
    const totalPages = Math.ceil(totalCount / limit);

    // Create watchlist mutation
    const createListMutation = useMutation({
        mutationFn: (data: { name: string; description?: string; isPublic: boolean }) => apiClient.createWatchlist(data),
        onSuccess: (res) => {
            if (res.success) {
                toast.success('Đã tạo danh sách thành công!');
                setIsCreateOpen(false);
                resetForm();
                queryClient.invalidateQueries({ queryKey: ['watchlists'] });
            } else {
                toast.error(res.error || 'Lỗi khi tạo danh sách.');
            }
        },
    });

    // Update watchlist mutation
    const updateListMutation = useMutation({
        mutationFn: (data: { id: string; name?: string; description?: string; isPublic?: boolean }) =>
            apiClient.updateWatchlist(data.id, { name: data.name, description: data.description, isPublic: data.isPublic }),
        onSuccess: (res) => {
            if (res.success) {
                toast.success('Cập nhật danh sách thành công!');
                setIsEditOpen(false);
                resetForm();
                queryClient.invalidateQueries({ queryKey: ['watchlists'] });
            } else {
                toast.error(res.error || 'Lỗi khi cập nhật danh sách.');
            }
        },
    });

    // Delete watchlist mutation
    const deleteListMutation = useMutation({
        mutationFn: (id: string) => apiClient.deleteWatchlist(id),
        onSuccess: (res) => {
            if (res.success) {
                toast.success('Đã xóa danh sách.');
                setDeleteConfirmList(null);
                queryClient.invalidateQueries({ queryKey: ['watchlists'] });
            } else {
                toast.error(res.error || 'Lỗi khi xóa danh sách.');
            }
        },
    });

    const resetForm = () => {
        setListName('');
        setListDesc('');
        setListPublic(false);
        setEditListId('');
    };

    const handleCreateSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!listName.trim()) return;
        createListMutation.mutate({
            name: listName.trim(),
            description: listDesc.trim() || undefined,
            isPublic: listPublic,
        });
    };

    const handleEditSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!listName.trim()) return;
        updateListMutation.mutate({
            id: editListId,
            name: listName.trim(),
            description: listDesc.trim(),
            isPublic: listPublic,
        });
    };

    const openEdit = (list: any) => {
        setEditListId(list.id);
        setListName(list.name);
        setListDesc(list.description || '');
        setListPublic(list.isPublic);
        setIsEditOpen(true);
    };

    const handleDelete = (id: string, name: string) => {
        setDeleteConfirmList({ id, name });
    };

    const copyShareLink = (id: string) => {
        const link = `${window.location.origin}/watchlist/${id}`;
        navigator.clipboard.writeText(link);
        toast.success('Đã copy link chia sẻ danh sách!');
    };

    if (isLoading) {
        return (
            <div className="flex flex-col items-center justify-center py-20 text-gray-400">
                <Loader2 className="w-8 h-8 animate-spin text-white mb-2" />
                <span>Đang tải danh sách phim của bạn...</span>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                    <h2 className="text-xl md:text-2xl font-bold text-white tracking-tight">Danh sách xem phim của tôi</h2>
                    <p className="text-xs text-zinc-400">Quản lý và chia sẻ các danh sách phim của bạn (Tối đa 10 danh sách)</p>
                </div>
                <button
                    onClick={() => {
                        resetForm();
                        setIsCreateOpen(true);
                    }}
                    disabled={totalCount >= 10}
                    className="flex items-center justify-center gap-2 border border-white bg-transparent hover:bg-white text-white hover:text-black disabled:opacity-50 disabled:cursor-not-allowed font-bold text-sm px-6 py-2.5 rounded-full transition-all duration-300 hover:shadow-[0_0_15px_rgba(255,255,255,0.3)] shrink-0 group"
                >
                    <Plus className="w-4 h-4 transition-transform group-hover:rotate-90" />
                    <span>Tạo danh sách ({totalCount}/10)</span>
                </button>
            </div>

            {watchlists.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 bg-[#1a1a1a]/30 border border-white/5 rounded-xl text-center px-4">
                    <p className="text-gray-400 text-sm">Bạn chưa có danh sách xem phim nào.</p>
                    <button
                        onClick={() => setIsCreateOpen(true)}
                        className="mt-4 text-xs font-semibold text-white hover:underline"
                    >
                        Tạo danh sách đầu tiên ngay
                    </button>
                </div>
            ) : (
                <>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {watchlists.map((list) => (
                            <div
                                key={list.id}
                                className="group relative bg-[#121212] hover:bg-[#181818] border border-white/5 hover:border-white/20 rounded-xl overflow-hidden shadow-lg transition-all duration-300 flex flex-col justify-between min-h-[180px]"
                            >
                                {/* Background Diagonal Posters */}
                                {list.previewMovies && list.previewMovies.length > 0 && (
                                    <div className="absolute inset-0 w-full h-full overflow-hidden z-0 pointer-events-none">
                                        <div className="absolute inset-0 flex w-[120%] -ml-[10%]">
                                            {list.previewMovies.slice(0, 3).map((url, i, arr) => {
                                                const isLast = i === arr.length - 1;
                                                const hasMore = (list.movieCount || 0) > 3;

                                                return (
                                                    <div
                                                        key={i}
                                                        className="relative flex-1 h-full border-r-[3px] border-[#121212] overflow-hidden"
                                                        style={{ transform: 'skewX(-15deg)' }}
                                                    >
                                                        <img
                                                            src={url}
                                                            className="absolute top-1/2 left-1/2 w-[150%] h-[150%] object-cover opacity-80"
                                                            style={{ transform: 'translate(-50%, -50%) skewX(15deg)' }}
                                                            loading="lazy"
                                                        />
                                                        {(isLast && hasMore) && (
                                                            <div className="absolute inset-0 bg-black/70 flex items-center justify-center backdrop-blur-[2px]">
                                                                <span className="text-white font-black text-2xl tracking-[0.2em] ml-2" style={{ transform: 'skewX(15deg)' }}>...</span>
                                                            </div>
                                                        )}
                                                    </div>
                                                );
                                            })}
                                        </div>
                                        {/* Gradient Overlay to make text readable */}
                                        <div className="absolute inset-0 bg-gradient-to-t from-[#121212] via-[#121212]/90 to-[#121212]/30" />
                                        <div className="absolute inset-0 bg-gradient-to-r from-[#121212]/80 via-[#121212]/40 to-transparent" />
                                    </div>
                                )}

                                <div className="relative z-10 p-4 sm:p-5 space-y-3 flex-1 flex flex-col">
                                    <div className="flex items-center justify-between drop-shadow-md">
                                        <span className="text-[10px] font-black text-zinc-300 uppercase tracking-widest bg-black/40 px-2 py-0.5 rounded-full backdrop-blur-md border border-white/5">
                                            {list.movieCount || 0} phim
                                        </span>
                                        <div className="flex items-center gap-1.5 text-xs text-zinc-400 bg-black/60 px-2 py-0.5 rounded-full backdrop-blur-md border border-white/5 shadow-sm">
                                            {list.isPublic ? (
                                                <>
                                                    <Globe className="w-3 h-3 text-emerald-400" />
                                                    <span className="text-[10px] font-bold text-emerald-400">Công khai</span>
                                                </>
                                            ) : (
                                                <>
                                                    <Lock className="w-3 h-3 text-zinc-400" />
                                                    <span className="text-[10px] font-bold text-zinc-400">Riêng tư</span>
                                                </>
                                            )}
                                        </div>
                                    </div>

                                    <div className="mt-auto drop-shadow-lg">
                                        <h3 className="text-sm sm:text-base font-black text-white group-hover:text-white transition-colors truncate">
                                            {list.name}
                                        </h3>
                                        <p className="text-[11px] sm:text-xs text-zinc-300 mt-1 line-clamp-2 min-h-[2.5rem] sm:min-h-[2rem]">
                                            {list.description || 'Không có mô tả.'}
                                        </p>
                                    </div>
                                </div>

                                <div className="relative z-10 border-t border-white/10 px-4 sm:px-5 py-3 bg-black/60 backdrop-blur-md flex items-center justify-between text-xs">
                                    <button
                                        onClick={() => setSelectedListId(list.id)}
                                        className="flex items-center gap-1.5 text-zinc-300 hover:text-white font-bold transition-colors"
                                    >
                                        <Eye className="w-4 h-4" />
                                        <span className="hidden sm:inline">Xem chi tiết</span>
                                        <span className="sm:hidden text-[11px]">Chi tiết</span>
                                    </button>

                                    <div className="flex items-center gap-3">
                                        {list.isPublic && (
                                            <button
                                                onClick={() => copyShareLink(list.id)}
                                                title="Copy link chia sẻ"
                                                className="text-zinc-400 hover:text-white transition-colors"
                                            >
                                                <ClipboardCheck className="w-4 h-4" />
                                            </button>
                                        )}
                                        <button
                                            onClick={() => openEdit(list)}
                                            title="Sửa"
                                            className="text-zinc-400 hover:text-white transition-colors"
                                        >
                                            <Edit2 className="w-4 h-4" />
                                        </button>
                                        <button
                                            onClick={() => handleDelete(list.id, list.name)}
                                            title="Xóa"
                                            className="text-zinc-400 hover:text-[#e50914] transition-colors"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* Pagination */}
                    {totalPages > 1 && (
                        <div className="flex justify-center pt-4">
                            <Pagination>
                                <PaginationContent>
                                    <PaginationItem>
                                        <PaginationPrevious
                                            href="#"
                                            onClick={(e) => {
                                                e.preventDefault();
                                                if (page > 1) setPage(page - 1);
                                            }}
                                        />
                                    </PaginationItem>
                                    {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                                        <PaginationItem key={p}>
                                            <PaginationLink
                                                href="#"
                                                isActive={page === p}
                                                onClick={(e) => {
                                                    e.preventDefault();
                                                    setPage(p);
                                                }}
                                            >
                                                {p}
                                            </PaginationLink>
                                        </PaginationItem>
                                    ))}
                                    <PaginationItem>
                                        <PaginationNext
                                            href="#"
                                            onClick={(e) => {
                                                e.preventDefault();
                                                if (page < totalPages) setPage(page + 1);
                                            }}
                                        />
                                    </PaginationItem>
                                </PaginationContent>
                            </Pagination>
                        </div>
                    )}
                </>
            )}

            {/* Create Watchlist Modal */}
            {isCreateOpen && (
                <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-200">
                    <div className="bg-[#121212] border border-white/10 rounded-xl max-w-md w-full p-6 space-y-4 shadow-2xl">
                        <div className="flex items-center justify-between border-b border-white/5 pb-3">
                            <h3 className="text-lg font-bold text-white">Tạo danh sách mới</h3>
                            <button onClick={() => setIsCreateOpen(false)} className="text-zinc-400 hover:text-white transition-colors">
                                <XButton />
                            </button>
                        </div>
                        <form onSubmit={handleCreateSubmit} className="space-y-4">
                            <div>
                                <label className="block text-xs uppercase font-semibold text-zinc-400 mb-1">Tên danh sách</label>
                                <input
                                    type="text"
                                    required
                                    value={listName}
                                    onChange={(e) => setListName(e.target.value)}
                                    placeholder="Ví dụ: Phim bom tấn 2026, Phim kinh dị..."
                                    maxLength={50}
                                    className="w-full bg-white/5 border border-white/10 rounded-lg px-3.5 py-2 text-sm text-white focus:outline-none focus:border-white"
                                />
                            </div>
                            <div>
                                <label className="block text-xs uppercase font-semibold text-zinc-400 mb-1">Mô tả (không bắt buộc)</label>
                                <textarea
                                    value={listDesc}
                                    onChange={(e) => setListDesc(e.target.value)}
                                    placeholder="Ghi chú về danh sách này..."
                                    maxLength={200}
                                    rows={3}
                                    className="w-full bg-white/5 border border-white/10 rounded-lg px-3.5 py-2 text-sm text-white focus:outline-none focus:border-white resize-none"
                                />
                            </div>
                            <div className="flex items-center justify-between py-2 border-t border-b border-white/5">
                                <div>
                                    <span className="block text-sm text-white font-medium">Chế độ công khai</span>
                                    <span className="text-[10px] text-zinc-500">Mọi người có thể xem và chia sẻ danh sách của bạn</span>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setListPublic(!listPublic)}
                                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                                        listPublic ? 'bg-white' : 'bg-zinc-700'
                                    }`}
                                >
                                    <span
                                        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full shadow ring-0 transition duration-200 ease-in-out ${
                                            listPublic ? 'bg-black translate-x-5' : 'bg-white translate-x-0'
                                        }`}
                                    />
                                </button>
                            </div>
                            <div className="flex gap-3 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setIsCreateOpen(false)}
                                    className="flex-1 bg-white/5 hover:bg-white/10 text-white rounded-lg py-2.5 text-xs font-bold transition-colors"
                                >
                                    Hủy
                                </button>
                                <button
                                    type="submit"
                                    disabled={!listName.trim() || createListMutation.isPending}
                                    className="flex-1 bg-white hover:bg-zinc-200 text-black rounded-lg py-2.5 text-xs font-bold transition-colors disabled:opacity-50"
                                >
                                    {createListMutation.isPending ? 'Đang tạo...' : 'Tạo danh sách'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Edit Watchlist Modal */}
            {isEditOpen && (
                <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-200">
                    <div className="bg-[#121212] border border-white/10 rounded-xl max-w-md w-full p-6 space-y-4 shadow-2xl">
                        <div className="flex items-center justify-between border-b border-white/5 pb-3">
                            <h3 className="text-lg font-bold text-white">Chỉnh sửa danh sách</h3>
                            <button onClick={() => setIsEditOpen(false)} className="text-zinc-400 hover:text-white transition-colors">
                                <XButton />
                            </button>
                        </div>
                        <form onSubmit={handleEditSubmit} className="space-y-4">
                            <div>
                                <label className="block text-xs uppercase font-semibold text-zinc-400 mb-1">Tên danh sách</label>
                                <input
                                    type="text"
                                    required
                                    value={listName}
                                    onChange={(e) => setListName(e.target.value)}
                                    maxLength={50}
                                    className="w-full bg-white/5 border border-white/10 rounded-lg px-3.5 py-2 text-sm text-white focus:outline-none focus:border-white"
                                />
                            </div>
                            <div>
                                <label className="block text-xs uppercase font-semibold text-zinc-400 mb-1">Mô tả</label>
                                <textarea
                                    value={listDesc}
                                    onChange={(e) => setListDesc(e.target.value)}
                                    maxLength={200}
                                    rows={3}
                                    className="w-full bg-white/5 border border-white/10 rounded-lg px-3.5 py-2 text-sm text-white focus:outline-none focus:border-white resize-none"
                                />
                            </div>
                            <div className="flex items-center justify-between py-2 border-t border-b border-white/5">
                                <div>
                                    <span className="block text-sm text-white font-medium">Chế độ công khai</span>
                                    <span className="text-[10px] text-zinc-500">Mọi người có thể xem và chia sẻ danh sách của bạn</span>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setListPublic(!listPublic)}
                                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                                        listPublic ? 'bg-white' : 'bg-zinc-700'
                                    }`}
                                >
                                    <span
                                        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full shadow ring-0 transition duration-200 ease-in-out ${
                                            listPublic ? 'bg-black translate-x-5' : 'bg-white translate-x-0'
                                        }`}
                                    />
                                </button>
                            </div>
                            <div className="flex gap-3 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setIsEditOpen(false)}
                                    className="flex-1 bg-white/5 hover:bg-white/10 text-white rounded-lg py-2.5 text-xs font-bold transition-colors"
                                >
                                    Hủy
                                </button>
                                <button
                                    type="submit"
                                    disabled={!listName.trim() || updateListMutation.isPending}
                                    className="flex-1 bg-white hover:bg-zinc-200 text-black rounded-lg py-2.5 text-xs font-bold transition-colors disabled:opacity-50"
                                >
                                    {updateListMutation.isPending ? 'Đang lưu...' : 'Lưu thay đổi'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Watchlist Movie List Modal */}
            {selectedListId && (
                <WatchlistDetailModal watchlistId={selectedListId} onClose={() => {
                    setSelectedListId(null);
                    // Refresh watchlists count
                    queryClient.invalidateQueries({ queryKey: ['watchlists'] });
                }} />
            )}

            {/* Delete Confirmation Modal using Common Dialog */}
            <Dialog open={!!deleteConfirmList} onOpenChange={(open) => !open && setDeleteConfirmList(null)}>
                <DialogContent className="max-w-sm" hideCloseButton>
                    <DialogHeader className="border-b border-white/5 pb-3">
                        <DialogTitle>Xóa danh sách</DialogTitle>
                    </DialogHeader>
                    <DialogDescription className="text-zinc-300">
                        Bạn chắc chắn muốn xóa danh sách <strong className="text-white font-bold">"{deleteConfirmList?.name}"</strong>? Hành động này không thể hoàn tác.
                    </DialogDescription>
                    <DialogFooter className="flex gap-3 pt-2">
                        <button
                            type="button"
                            onClick={() => setDeleteConfirmList(null)}
                            className="flex-1 bg-white/5 hover:bg-white/10 text-white rounded-lg py-2.5 text-xs font-bold transition-colors"
                        >
                            Hủy
                        </button>
                        <button
                            type="button"
                            disabled={deleteListMutation.isPending}
                            onClick={() => deleteConfirmList && deleteListMutation.mutate(deleteConfirmList.id)}
                            className="flex-1 bg-white hover:bg-zinc-200 text-black rounded-lg py-2.5 text-xs font-bold transition-colors disabled:opacity-50"
                        >
                            {deleteListMutation.isPending ? 'Đang xóa...' : 'Xóa'}
                        </button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}

function XButton() {
    return (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
        </svg>
    );
}
