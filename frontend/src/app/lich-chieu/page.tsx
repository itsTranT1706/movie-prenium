import { SchedulePageClient } from '@/features/schedule';

export const metadata = {
    title: 'Lịch chiếu phim',
    description: 'Phim mới và tập mới phát hành mỗi ngày.',
};

export default function SchedulePage() {
    return <SchedulePageClient />;
}
