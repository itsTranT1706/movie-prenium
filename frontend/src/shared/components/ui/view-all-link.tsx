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
      className={`group flex items-center h-7 md:h-8 rounded-full border border-white/20 text-zinc-300 hover:text-white hover:border-white transition-all duration-500 overflow-hidden px-2 hover:px-4 bg-white/5 hover:bg-[#2a2a2a] ${className}`}
    >
      <div className="flex items-center overflow-hidden transition-all duration-500 ease-[cubic-bezier(0.4,0,0.2,1)] max-w-0 opacity-0 group-hover:max-w-[100px] group-hover:opacity-100 group-hover:mr-1">
        <span className="whitespace-nowrap text-[10px] md:text-[11px] font-black uppercase tracking-wider leading-none mt-[1px]">
          {label}
        </span>
      </div>
      <ChevronRight className="w-4 h-4 md:w-4.5 md:h-4.5 transition-transform duration-300 shrink-0 group-hover:translate-x-0.5" />
    </Link>
  );
};

export default ViewAllLink;
