'use client';

import React from 'react';
import { LogIn, LogOut, User as UserIcon } from 'lucide-react';
import Link from 'next/link';
import { useAuth } from '@/features/auth';

export function BlogHeader() {
  const { user, logout } = useAuth();

  return (
    <header className="sticky top-0 z-50 backdrop-blur-md bg-[#07070a]/80 border-b border-slate-800/60 px-4 md:px-8 py-3">
      <div className="max-w-7xl mx-auto flex items-center justify-between">
        <div className="flex items-center gap-6">
          <Link href="/" className="flex items-center gap-2 select-none group">
            <span className="text-2xl font-black uppercase tracking-tighter text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-teal-500 transition-all duration-300 group-hover:brightness-110">
              PhePHIM
            </span>
            <span className="px-1.5 py-0.5 text-[8px] font-bold bg-slate-800 text-slate-400 border border-slate-700/60 rounded tracking-wider">BLOG</span>
          </Link>
        </div>

        <div className="flex items-center gap-4">
          {user ? (
            <div className="flex items-center gap-3">
              <div className="hidden sm:flex flex-col text-right">
                <span className="text-xs font-bold text-slate-300">{user.name || user.email}</span>
                <span className="text-[10px] text-emerald-400 font-medium">Thành viên</span>
              </div>
              {user.avatar ? (
                <img src={user.avatar} className="w-8 h-8 rounded-full border border-slate-700 object-cover" alt="avatar" />
              ) : (
                <div className="w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center border border-slate-700">
                  <UserIcon className="w-4 h-4 text-slate-400" />
                </div>
              )}
              <button
                onClick={() => logout()}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800/80 hover:bg-red-500/20 hover:text-red-400 border border-slate-700/80 hover:border-red-500/30 text-xs font-bold rounded-lg transition-all cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Đăng xuất</span>
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                href="/login"
                className="flex items-center gap-1.5 px-3.5 py-1.5 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-slate-950 text-xs font-bold rounded-lg transition-all shadow-md shadow-emerald-500/10 hover:shadow-emerald-500/25"
              >
                <LogIn className="w-3.5 h-3.5 text-slate-950" />
                Đăng nhập
              </Link>
              <Link
                href="/register"
                className="hidden sm:flex items-center gap-1.5 px-3.5 py-1.5 bg-slate-900 border border-slate-800 hover:bg-slate-800 text-slate-300 text-xs font-bold rounded-lg transition-all"
              >
                Đăng ký
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

export default BlogHeader;
