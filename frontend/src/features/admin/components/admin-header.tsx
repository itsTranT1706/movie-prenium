'use client';

import React from 'react';
import {
    Search,
    Bell,
    ExternalLink,
    LogOut,
    Menu,
} from 'lucide-react';
import { useAuth } from '@/features/auth';
import Link from 'next/link';

const iconButton =
    'w-9 h-9 flex items-center justify-center rounded-lg text-admin-muted hover:text-admin-text hover:bg-admin-card transition-colors duration-150 ease-admin focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-admin-secondary';

export function AdminHeader() {
    const { user, logout } = useAuth();

    return (
        <header className="h-16 bg-admin-page border-b border-admin-line flex items-center justify-between gap-4 px-6 lg:px-8 sticky top-0 z-40">
            <div className="flex items-center gap-3 flex-1 max-w-md">
                <button className={`${iconButton} lg:hidden`} aria-label="Mở menu">
                    <Menu className="w-[18px] h-[18px]" strokeWidth={1.5} />
                </button>

                <label className="relative w-full hidden md:block">
                    <span className="sr-only">Tìm kiếm</span>
                    <Search
                        className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-admin-muted pointer-events-none"
                        strokeWidth={1.5}
                    />
                    <input
                        type="text"
                        placeholder="Tìm phim, người dùng, banner"
                        className="w-full h-9 bg-admin-card border border-admin-line rounded-lg pl-9 pr-3 text-sm text-admin-text placeholder:text-admin-muted focus:outline-none focus:border-admin-secondary/40 focus:bg-admin-raised transition-colors duration-150 ease-admin"
                    />
                </label>
            </div>

            <div className="flex items-center gap-1">
                <Link
                    href="/"
                    target="_blank"
                    className="hidden sm:flex h-9 items-center gap-2 px-3 rounded-lg text-sm text-admin-secondary hover:text-admin-text hover:bg-admin-card transition-colors duration-150 ease-admin"
                >
                    <ExternalLink className="w-4 h-4" strokeWidth={1.5} />
                    <span>Trang chủ</span>
                </Link>

                <button className={iconButton} aria-label="Thông báo">
                    <Bell className="w-[18px] h-[18px]" strokeWidth={1.5} />
                </button>

                <div className="h-6 w-px bg-admin-line mx-3" />

                <div className="relative group flex items-center gap-3">
                    <div className="hidden sm:flex flex-col items-end">
                        <span className="text-sm text-admin-text leading-5">{user?.name}</span>
                        <span className="text-xs text-admin-muted leading-4">Quản trị viên</span>
                    </div>

                    <button
                        className="w-8 h-8 rounded-full bg-admin-raised border border-admin-line overflow-hidden focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-admin-secondary"
                        aria-label="Tài khoản"
                    >
                        {user?.avatar ? (
                            <img src={user.avatar} alt={user.name} className="w-full h-full object-cover" />
                        ) : (
                            <span className="w-full h-full flex items-center justify-center text-xs text-admin-secondary">
                                {user?.name?.[0]?.toUpperCase()}
                            </span>
                        )}
                    </button>

                    <div className="absolute top-full right-0 pt-2 w-48 opacity-0 invisible translate-y-1 group-hover:opacity-100 group-hover:visible group-hover:translate-y-0 group-focus-within:opacity-100 group-focus-within:visible group-focus-within:translate-y-0 transition-[opacity,transform] duration-200 ease-admin z-50">
                        <div className="p-1 bg-admin-card border border-admin-line rounded-xl shadow-[0_8px_24px_rgba(0,0,0,0.4)]">
                            <button
                                onClick={() => logout()}
                                className="w-full h-9 flex items-center gap-2.5 px-3 rounded-lg text-sm text-admin-secondary hover:text-admin-text hover:bg-admin-raised transition-colors duration-150 ease-admin"
                            >
                                <LogOut className="w-4 h-4" strokeWidth={1.5} />
                                <span>Đăng xuất</span>
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </header>
    );
}
