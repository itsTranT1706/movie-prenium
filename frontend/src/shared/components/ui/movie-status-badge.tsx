import { CheckCircle2, Loader2 } from 'lucide-react';

interface MovieStatusBadgeProps {
    status?: string;
    episodeCurrent?: string;
    className?: string;
}

export function MovieStatusBadge({ status, episodeCurrent, className = '' }: MovieStatusBadgeProps) {
    if (!status && !episodeCurrent) return null;

    const isCompleted = status === 'completed' || status === 'complete' || episodeCurrent?.toLowerCase().includes('hoàn tất') || episodeCurrent?.toLowerCase().includes('full');

    const formattedEpisode = episodeCurrent?.replace(/Tập\s*/i, 'Tập ') || '';

    return (
        <div className={`inline-flex items-center gap-2 py-1 pl-3 pr-8 text-sm font-semibold transition-all ${className} ${
            isCompleted 
                ? 'bg-gradient-to-r from-[#22C55E]/30 via-[#22C55E]/10 to-transparent text-[#22C55E]'
                : 'bg-gradient-to-r from-[#3B82F6]/30 via-[#3B82F6]/10 to-transparent text-[#3B82F6]'
        }`}>
            {isCompleted ? (
                <>
                    <CheckCircle2 className="w-4 h-4 text-[#22C55E]" />
                    Đã hoàn thành{formattedEpisode && formattedEpisode !== 'Full' && !formattedEpisode.toLowerCase().includes('hoàn tất') ? `: ${formattedEpisode}` : ''}
                </>
            ) : (
                <>
                    <Loader2 className="w-4 h-4 animate-spin text-[#3B82F6]" />
                    Đang chiếu{formattedEpisode ? `: ${formattedEpisode}` : ''}
                </>
            )}
        </div>
    );
}
