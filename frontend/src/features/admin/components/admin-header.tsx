'use client';

import React from 'react';
import { 
    Search, 
    Bell, 
    ExternalLink,
    LogOut,
    Menu,
    Plus
} from 'lucide-react';
import { useAuth } from '@/features/auth';
import Link from 'next/link';

export function AdminHeader() {
    const { user, logout } = useAuth();

    return (
        <header className="h-16 bg-[#09090b] border-b border-white/5 flex items-center justify-between px-6 sticky top-0 z-40 backdrop-blur-md bg-opacity-80">
            {/* Left: Global Search or Title workaround */}
            <div className="flex items-center gap-4 flex-1 max-w-xl">
                <button className="lg:hidden text-zinc-400 hover:text-white transition-colors">
                    <Menu className="w-6 h-6" />
                </button>
                
                <div className="relative w-full group hidden md:block">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500 group-focus-within:text-[#e50914] transition-colors" />
                    <input 
                        type="text" 
                        placeholder="Tìm kiếm phim, người dùng, banner..."
                        className="w-full bg-white/5 border border-white/5 rounded-full py-2 pl-10 pr-4 text-xs focus:outline-none focus:ring-1 focus:ring-[#e50914]/50 focus:bg-white/10 transition-all"
                    />
                </div>
            </div>

            {/* Right: Actions & Profile */}
            <div className="flex items-center gap-4">
                <Link 
                    href="/" 
                    target="_blank"
                    className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 bg-white/5 hover:bg-white/10 text-zinc-300 hover:text-white rounded-lg text-xs font-medium transition-all"
                >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Xem trang chủ</span>
                </Link>

                <div className="relative">
                    <button className="relative w-9 h-9 flex items-center justify-center rounded-lg bg-white/5 hover:bg-white/10 text-zinc-400 hover:text-white transition-all">
                        <Bell className="w-5 h-5" />
                        <span className="absolute top-2 right-2.5 w-2.5 h-2.5 bg-[#e50914] border-2 border-[#09090b] rounded-full" />
                    </button>
                </div>

                <div className="h-8 w-[1px] bg-white/5 mx-1" />

                <div className="flex items-center gap-3 pl-1">
                    <div className="flex flex-col items-end hidden sm:flex">
                        <span className="text-xs font-bold text-white leading-tight">{user?.name}</span>
                        <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider">Trình quản lý</span>
                    </div>
                    
                    <div className="relative group">
                        <button className="w-9 h-9 rounded-full bg-[#1e1e20] border border-white/10 overflow-hidden ring-offset-2 ring-offset-[#09090b] group-hover:ring-2 ring-[#e50914]/50 transition-all">
                            {user?.avatar ? (
                                <img src={user.avatar} alt={user.name} className="w-full h-full object-cover" />
                            ) : (
                                <div className="w-full h-full flex items-center justify-center text-xs font-bold text-white">
                                    {user?.name?.[0]?.toUpperCase()}
                                </div>
                            )}
                        </button>
                        
                        <div className="absolute top-full right-0 mt-2 w-48 bg-[#18181b] border border-white/10 rounded-xl shadow-2xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 transform origin-top-right scale-95 group-hover:scale-100 z-50 overflow-hidden">
                            <div className="p-1 px-1.5 pt-1.5">
                                <button
                                    onClick={() => logout()}
                                    className="w-full flex items-center gap-3 px-3 py-2.5 text-xs text-red-500 hover:bg-red-500/10 rounded-lg transition-all"
                                >
                                    <LogOut className="w-4 h-4" />
                                    <span className="font-bold">Đăng xuất</span>
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </header>
    );
}
