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
        <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-semibold transition-all border ${className} ${
            isCompleted 
                ? 'bg-transparent text-[#22C55E] border-[#22C55E]/50'
                : 'bg-transparent text-[#3B82F6] border-[#3B82F6]/50'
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
