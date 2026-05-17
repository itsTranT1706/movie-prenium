import React from 'react';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';

interface ViewAllLinkProps {
  href: string;
  label?: string;
  className?: string;
}

export const ViewAllLink: React.FC<ViewAllLinkProps> = ({ 
  href, 
  label = 'Xem thêm', 
  className = '' 
}) => {
  return (
    <Link
      href={href}
      className={`group flex items-center h-7 md:h-8 rounded-full border border-white/20 text-zinc-300 hover:text-white hover:border-white transition-all duration-500 overflow-hidden pr-2 pl-2 hover:pl-4 bg-white/5 hover:bg-white/10 ${className}`}
    >
      <span className="w-0 opacity-0 group-hover:w-auto group-hover:opacity-100 overflow-hidden whitespace-nowrap text-[10px] md:text-[11px] font-black uppercase tracking-wider transition-all duration-500 ease-out origin-left pr-2">
        {label}
      </span>
      <ChevronRight className="w-4 h-4 md:w-4.5 md:h-4.5 transition-transform duration-500 group-hover:rotate-12" />
    </Link>
  );
};

export default ViewAllLink;
