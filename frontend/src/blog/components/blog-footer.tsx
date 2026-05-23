'use client';

import React from 'react';
import Link from 'next/link';

export function BlogFooter() {
  return (
    <footer className="border-t border-slate-800/60 bg-[#040406] py-8 px-4 md:px-8 mt-20 w-full">
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-slate-500 text-xs">
        <div className="flex items-center gap-2">
          <span className="font-black uppercase tracking-tighter text-slate-400">PhePHIM News</span>
          <span>© {new Date().getFullYear()} Cộng đồng thảo luận điện ảnh.</span>
        </div>
        <div className="flex items-center gap-4">
          <Link href="/terms" className="hover:text-slate-300 transition-colors">Điều khoản</Link>
          <Link href="/privacy" className="hover:text-slate-300 transition-colors">Bảo mật</Link>
          <Link href="/dmca" className="hover:text-slate-300 transition-colors">DMCA</Link>
        </div>
      </div>
    </footer>
  );
}

export default BlogFooter;
