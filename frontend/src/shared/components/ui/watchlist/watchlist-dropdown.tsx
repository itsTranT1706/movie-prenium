'use client';

import React, { useState } from 'react';
import { Loader2, ListPlus, Check, Globe, Lock, X } from 'lucide-react';
import { cn } from '@/shared/lib/utils';
import { ParticleBurst } from './particle-burst';

interface WatchlistDropdownProps {
    isLoading: boolean;
    watchlists: any[];
    containingListIds: string[];
    handleToggleList: (id: string, isAdded: boolean) => void;
    handleCreateList: (name: string, isPublic: boolean) => void;
    isMutating: boolean;
    watchlistsCount: number;
    particles: any[];
    onClose: () => void;
}

export function WatchlistDropdownContent({
    isLoading,
    watchlists,
    containingListIds,
    handleToggleList,
    handleCreateList,
    isMutating,
    watchlistsCount,
    particles,
    onClose,
}: WatchlistDropdownProps) {
    const [isCreatingNew, setIsCreatingNew] = useState(false);
    const [newListName, setNewListName] = useState('');
    const [newListPublic, setNewListPublic] = useState(false);

    const onCreateList = (e: React.FormEvent) => {
        e.preventDefault();
        if (!newListName.trim()) return;
        if (watchlistsCount >= 10) {
            return;
        }
        handleCreateList(newListName.trim(), newListPublic);
        setNewListName('');
        setIsCreatingNew(false);
    };

    if (isLoading) {
        return (
            <div className="flex items-center justify-center py-6 text-gray-400 text-xs">
                <Loader2 className="w-5 h-5 animate-spin mr-2" />
                <span>Đang tải danh sách...</span>
            </div>
        );
    }

    if (isCreatingNew) {
        return (
            <form onSubmit={onCreateList} className="space-y-3">
                <div>
                    <label className="block text-[10px] uppercase font-bold text-gray-400 mb-1">Tên danh sách</label>
                    <input
                        type="text"
                        autoFocus
                        value={newListName}
                        onChange={(e) => setNewListName(e.target.value)}
                        placeholder="Nhập tên..."
                        maxLength={50}
                        className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-white"
                    />
                </div>
                <div className="flex items-center justify-between py-1">
                    <span className="text-xs text-gray-300">Công khai với mọi người</span>
                    <button
                        type="button"
                        onClick={() => setNewListPublic(!newListPublic)}
                        className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                            newListPublic ? 'bg-white' : 'bg-gray-700'
                        }`}
                    >
                        <span
                            className={`pointer-events-none inline-block h-4 w-4 transform rounded-full shadow ring-0 transition duration-200 ease-in-out ${
                                newListPublic ? 'bg-black translate-x-4' : 'bg-white translate-x-0'
                            }`}
                        />
                    </button>
                </div>
                <div className="flex gap-2 pt-2">
                    <button
                        type="button"
                        onClick={() => setIsCreatingNew(false)}
                        className="flex-1 bg-white/5 hover:bg-white/10 text-white rounded-lg py-1.5 text-xs font-semibold transition-colors"
                    >
                        Hủy
                    </button>
                    <button
                        type="submit"
                        disabled={!newListName.trim() || isMutating}
                        className="flex-1 bg-white hover:bg-zinc-200 text-black rounded-lg py-1.5 text-xs font-semibold transition-colors disabled:opacity-50"
                    >
                        Tạo
                    </button>
                </div>
            </form>
        );
    }

    return (
        <div className="space-y-3">
            {watchlists.length === 0 ? (
                <div className="text-center py-4 text-xs text-gray-400">Bạn chưa có danh sách nào.</div>
            ) : (
                <div className="max-h-48 overflow-y-auto space-y-1.5 scrollbar-thin pr-1">
                    {watchlists.map((list) => {
                        const isAdded = containingListIds.includes(list.id);
                        return (
                            <button
                                key={list.id}
                                onClick={() => handleToggleList(list.id, isAdded)}
                                className="w-full flex items-center justify-between p-2 rounded-lg hover:bg-white/5 transition-colors text-left group"
                            >
                                <div className="flex items-center gap-2">
                                    <div className="relative flex items-center justify-center">
                                        <div className={`w-4 h-4 rounded border flex items-center justify-center transition-all duration-200 active:scale-95 ${
                                            isAdded
                                                ? 'bg-white border-white text-black scale-100'
                                                : 'border-white/20 group-hover:border-white/40 scale-95'
                                        }`}>
                                            {isAdded && <Check className="w-3 h-3 stroke-[3] animate-in zoom-in-50 duration-150" />}
                                        </div>
                                        <ParticleBurst particles={particles} />
                                    </div>
                                    <span className="text-xs font-medium text-gray-200 group-hover:text-white truncate max-w-[160px]">
                                        {list.name}
                                    </span>
                                </div>
                                <div className="flex items-center gap-1.5 text-[10px] text-gray-400">
                                    {list.isPublic ? <Globe className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
                                    <span>({list.movieCount || 0}/20)</span>
                                </div>
                            </button>
                        );
                    })}
                </div>
            )}

            <button
                type="button"
                onClick={() => setIsCreatingNew(true)}
                disabled={watchlists.length >= 10}
                className="w-full flex items-center justify-center gap-2 border border-dashed border-white/20 hover:border-white/40 rounded-lg py-2 text-xs font-semibold text-gray-300 hover:text-white transition-all disabled:opacity-50"
            >
                <ListPlus className="w-4 h-4" />
                <span>Tạo danh sách mới ({watchlists.length}/10)</span>
            </button>
        </div>
    );
}