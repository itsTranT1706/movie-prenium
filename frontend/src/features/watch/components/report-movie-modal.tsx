import React, { useState } from 'react';
import { Flag, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/shared/components/ui/dialog';
import { apiClient } from '@/shared/lib/api/client';
import { useAuth } from '@/features/auth';

interface ReportMovieModalProps {
    movieId: string;
    movieTitle: string;
    episodeId?: string;
    trigger?: React.ReactNode;
}

const REPORT_REASONS = [
    'Video không phát được',
    'Phụ đề/Thuyết minh không khớp',
    'Lỗi âm thanh',
    'Nội dung phim sai',
    'Chất lượng hình ảnh quá mờ',
    'Khác'
];

export function ReportMovieModal({ movieId, movieTitle, episodeId, trigger }: ReportMovieModalProps) {
    const { isAuthenticated } = useAuth();
    const [open, setOpen] = useState(false);
    const [reason, setReason] = useState(REPORT_REASONS[0]);
    const [details, setDetails] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        
        if (!isAuthenticated) {
            toast.error('Vui lòng đăng nhập để báo lỗi!');
            return;
        }

        // Đóng modal và báo thành công ngay lập tức (Optimistic UI / Fire-and-forget)
        toast.success('Cảm ơn bạn đã báo cáo. Chúng tôi sẽ kiểm tra và khắc phục sớm nhất!');
        setOpen(false);

        // Bắn API chạy ngầm phía sau
        apiClient.createReport({
            movieId,
            episodeId,
            reason,
            details
        }).catch((error: any) => {
            console.error('Failed to submit report:', error);
            // Có thể bỏ qua không hiển thị lỗi cho user để không làm gián đoạn trải nghiệm, 
            // hoặc hiển thị một thông báo nhỏ nếu thực sự cần thiết.
        });

        // Reset form
        setDetails('');
        setReason(REPORT_REASONS[0]);
    };

    const handleOpenChange = (newOpen: boolean) => {
        if (newOpen && !isAuthenticated) {
            toast.error('Vui lòng đăng nhập để báo lỗi phim!');
            return;
        }
        setOpen(newOpen);
    };

    return (
        <Dialog open={open} onOpenChange={handleOpenChange}>
            <DialogTrigger asChild>
                {trigger || (
                    <button className="w-10 h-10 flex items-center justify-center border-2 border-gray-500 hover:border-white bg-white/10 hover:bg-white/20 text-white rounded-full transition-all">
                        <Flag size={20} />
                    </button>
                )}
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Báo lỗi phim</DialogTitle>
                    <DialogDescription>
                        Bạn đang báo lỗi cho phim: <strong className="text-white">{movieTitle}</strong> {episodeId ? `(Tập ${episodeId})` : ''}
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4 py-2">
                    <div className="space-y-2">
                        <label className="text-sm font-medium text-white">Lý do báo lỗi</label>
                        <select
                            value={reason}
                            onChange={(e) => setReason(e.target.value)}
                            className="w-full bg-[#1e1e1e] border border-white/20 rounded-lg p-2.5 text-white focus:outline-none focus:ring-1 focus:ring-white/50"
                        >
                            {REPORT_REASONS.map((r) => (
                                <option key={r} value={r}>{r}</option>
                            ))}
                        </select>
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm font-medium text-white">Chi tiết bổ sung (tùy chọn)</label>
                        <textarea
                            value={details}
                            onChange={(e) => setDetails(e.target.value)}
                            placeholder="Mô tả rõ hơn về lỗi (nếu có)..."
                            className="w-full bg-[#1e1e1e] border border-white/20 rounded-lg p-2.5 text-white focus:outline-none focus:ring-1 focus:ring-white/50 h-24 resize-none"
                        />
                    </div>

                    <DialogFooter className="mt-6">
                        <button
                            type="button"
                            onClick={() => setOpen(false)}
                            className="px-4 py-2 rounded-lg font-medium text-white hover:bg-white/10 transition-colors"
                        >
                            Hủy
                        </button>
                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className="px-4 py-2 rounded-lg font-medium bg-[#e50914] text-white hover:bg-red-700 transition-colors flex items-center justify-center min-w-[100px]"
                        >
                            {isSubmitting ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Gửi báo cáo'}
                        </button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
