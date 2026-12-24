import { Crown } from 'lucide-react';

/** Marks a movie we host ourselves. */
export function ExclusiveBadge({ className = '' }: { className?: string }) {
    return (
        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded bg-gradient-to-r from-amber-300 to-yellow-500 text-black text-[10px] font-bold whitespace-nowrap shadow-sm ${className}`}>
            <Crown className="w-3 h-3 stroke-[2.5]" />
            Đặc quyền
        </span>
    );
}
