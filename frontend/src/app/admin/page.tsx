'use client';

import React from 'react';
import { motion } from 'framer-motion';
import {
    Send,
    Loader2,
    Eye,
    CalendarDays,
    CalendarRange,
    CalendarClock,
    Clapperboard,
    Users,
    Timer,
    type LucideIcon,
} from 'lucide-react';
import { cn } from '@/shared/lib/utils';
import { apiClient } from '@/shared/lib/api';
import { AdminEmpty, AdminPageHeader, StatusLabel, StatusDot } from '@/features/admin/components/admin-ui';
import { Avatar, AvatarFallback } from '@/features/admin/ui/avatar';
import { Button } from '@/features/admin/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle, CardAction } from '@/features/admin/ui/card';
import { Badge } from '@/features/admin/ui/badge';

type Stat = { name: string; value: string; change?: string; trend?: string };
type Activity = { user: string; action: string; time: string; color?: string };

/** Stats about views; the rest describe the catalog and the user base. */
const VIEW_STAT_NAMES = ['Tổng lượt xem', 'Xem hôm nay', 'Xem tháng này', 'Xem năm nay'];
/** The figure that leads the screen gets the tally dot. */
const KEY_STAT_NAME = 'Xem hôm nay';

const PLACEHOLDER_STATS: Stat[] = [
    ...VIEW_STAT_NAMES,
    'Phim & Series',
    'Người dùng active',
    'Thời gian xem TB',
].map((name) => ({ name, value: '—' }));

/** The API sends a period label in `change`; "Live" carries no information, so it is hidden. */
function periodLabel(change?: string): string | null {
    if (!change || change === 'Live') return null;
    if (change === 'All time') return 'Từ trước tới nay';
    return change;
}

/** Backend colours activities with Tailwind classes; map them to the palette's meaning. */
function activityTone(color?: string): 'positive' | 'negative' | 'running' | 'neutral' {
    if (!color) return 'neutral';
    if (color.includes('green')) return 'positive';
    if (color.includes('red')) return 'negative';
    if (color.includes('yellow')) return 'running';
    return 'neutral';
}

function relativeTime(iso: string): string {
    const diffMins = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
    const diffHrs = Math.round(diffMins / 60);
    if (diffMins < 60) return `${diffMins} phút trước`;
    if (diffHrs < 24) return `${diffHrs} giờ trước`;
    return `${Math.round(diffHrs / 24)} ngày trước`;
}

const STAT_ICONS: Record<string, LucideIcon> = {
    'Tổng lượt xem': Eye,
    'Xem hôm nay': CalendarClock,
    'Xem tháng này': CalendarDays,
    'Xem năm nay': CalendarRange,
    'Phim & Series': Clapperboard,
    'Người dùng active': Users,
    'Thời gian xem TB': Timer,
};

const TONE_LABEL = { positive: 'Thành công', negative: 'Lỗi', running: 'Đang chạy', neutral: 'Tài khoản' } as const;

/** Statistics card after AdminCN statistics-card-01: icon chip, figure, title, caption. */
function StatisticsCard({ stat, loading }: { stat: Stat; loading: boolean }) {
    const period = periodLabel(stat.change);
    const Icon = STAT_ICONS[stat.name] ?? Eye;
    const isKey = stat.name === KEY_STAT_NAME;
    return (
        <Card>
            <CardHeader className="flex items-center gap-2">
                <div className="flex size-8 shrink-0 items-center justify-center rounded-sm bg-ad-primary/10 text-ad-primary">
                    <Icon className="size-4" />
                </div>
                <span
                    className={cn(
                        'font-admin-mono text-2xl font-semibold tabular-nums',
                        loading ? 'text-ad-muted-foreground' : 'text-ad-foreground'
                    )}
                >
                    {loading ? '—' : stat.value}
                </span>
                {isKey && !loading && <StatusDot tone="running" className="ml-auto" />}
            </CardHeader>
            <CardContent className="flex flex-col gap-1">
                <span className="text-sm font-medium">{stat.name}</span>
                <span className="h-4 text-xs text-ad-muted-foreground">{period}</span>
            </CardContent>
        </Card>
    );
}

export default function AdminOverviewPage() {
    const [isBackingUp, setIsBackingUp] = React.useState(false);
    const [backupStatus, setBackupStatus] = React.useState<{ type: 'success' | 'error'; message: string } | null>(null);
    const [statsData, setStatsData] = React.useState<any>(null);
    const [isLoadingStats, setIsLoadingStats] = React.useState(true);

    React.useEffect(() => {
        const fetchStats = async () => {
            try {
                const res = await apiClient.getAdminOverviewStats();
                if (res?.success) {
                    setStatsData(res.data);
                }
            } catch (error) {
                console.error("Failed to fetch dashboard stats", error);
            } finally {
                setIsLoadingStats(false);
            }
        };
        fetchStats();
    }, []);

    const handleTriggerBackup = async () => {
        try {
            setIsBackingUp(true);
            setBackupStatus(null);
            const res = (await apiClient.triggerBackupTelegram()) as any;
            if (res?.success) {
                setBackupStatus({
                    type: 'success',
                    message: 'Đã sao lưu DB và gửi sang Telegram',
                });
            } else {
                setBackupStatus({
                    type: 'error',
                    message: res?.message || 'Chưa cấu hình Telegram token hoặc chat ID',
                });
            }
        } catch (err: any) {
            setBackupStatus({
                type: 'error',
                message: err?.message || 'Không kết nối được tới server',
            });
        } finally {
            setIsBackingUp(false);
        }
    };

    const displayStats: Stat[] = statsData?.stats || PLACEHOLDER_STATS;
    const viewStats = displayStats.filter((s) => VIEW_STAT_NAMES.includes(s.name));
    const libraryStats = displayStats.filter((s) => !VIEW_STAT_NAMES.includes(s.name));
    const displayActivities: Activity[] = statsData?.activities || [];

    const today = new Intl.DateTimeFormat('vi-VN', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
    }).format(new Date());

    return (
        <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            className="space-y-6"
        >
            <AdminPageHeader
                title="Tổng quan"
                description={
                    <>
                        <span className="inline-block first-letter:uppercase">{today}</span>
                        <span> · số liệu làm mới mỗi 5 phút</span>
                    </>
                }
                actions={
                    <div className="flex flex-col gap-2 sm:items-end">
                        <Button variant="outline" onClick={handleTriggerBackup} disabled={isBackingUp}>
                            {isBackingUp ? <Loader2 className="animate-spin" /> : <Send />}
                            {isBackingUp ? 'Đang sao lưu' : 'Sao lưu DB sang Telegram'}
                        </Button>
                        {backupStatus && (
                            <StatusLabel tone={backupStatus.type === 'success' ? 'positive' : 'negative'}>
                                {backupStatus.message}
                            </StatusLabel>
                        )}
                    </div>
                }
            />

            {/* Views */}
            <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
                {viewStats.map((stat) => (
                    <StatisticsCard key={stat.name} stat={stat} loading={isLoadingStats} />
                ))}
            </div>

            {/* Catalog and users */}
            <div className="grid gap-6 sm:grid-cols-3">
                {libraryStats.map((stat) => (
                    <StatisticsCard key={stat.name} stat={stat} loading={isLoadingStats} />
                ))}
            </div>

            {/* Views over time + recent activity */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3 lg:items-start">
                <Card className="lg:col-span-2">
                    <CardHeader>
                        <CardTitle>Lượt xem theo giờ</CardTitle>
                        <CardDescription>Hôm nay, 00:00 tới 23:59</CardDescription>
                        <CardAction>
                            <Badge variant="outline" className="font-normal text-ad-muted-foreground">
                                Chưa có dữ liệu
                            </Badge>
                        </CardAction>
                    </CardHeader>
                    <CardContent>
                        <div className="flex h-60 flex-col items-center justify-center">
                            <AdminEmpty
                                title="Backend chưa ghi lượt xem theo giờ"
                                description="Biểu đồ sẽ hiện ở đây khi có dữ liệu theo giờ. Tổng theo ngày, tháng, năm đã có ở trên."
                            />
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Hoạt động gần đây</CardTitle>
                        <CardDescription>Đăng ký mới và kết quả job</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <ul className="divide-y">
                            {isLoadingStats ? (
                                <li className="flex items-center gap-2 py-3 text-sm text-ad-muted-foreground">
                                    <Loader2 className="size-4 animate-spin" />
                                    Đang tải
                                </li>
                            ) : displayActivities.length > 0 ? (
                                displayActivities.map((activity, i) => {
                                    const tone = activityTone(activity.color);
                                    return (
                                        <li key={i} className="flex items-start gap-3 py-3 first:pt-0">
                                            <Avatar className="size-8">
                                                <AvatarFallback className="text-xs">
                                                    {activity.user?.[0]?.toUpperCase() ?? '?'}
                                                </AvatarFallback>
                                            </Avatar>
                                            <div className="min-w-0 flex-1">
                                                <p className="line-clamp-2 text-sm text-ad-muted-foreground">
                                                    <span className="font-medium text-ad-foreground">{activity.user}</span> {activity.action}
                                                </p>
                                                <div className="mt-1.5 flex items-center gap-2">
                                                    <StatusLabel tone={tone}>{TONE_LABEL[tone]}</StatusLabel>
                                                    <span className="font-admin-mono text-xs tabular-nums text-ad-muted-foreground">
                                                        {relativeTime(activity.time)}
                                                    </span>
                                                </div>
                                            </div>
                                        </li>
                                    );
                                })
                            ) : (
                                <li className="py-3 text-sm text-ad-muted-foreground">Chưa có hoạt động nào gần đây</li>
                            )}
                        </ul>
                    </CardContent>
                    <CardFooter>
                        <Button variant="outline" className="w-full">
                            Xem tất cả nhật ký
                        </Button>
                    </CardFooter>
                </Card>
            </div>
        </motion.div>
    );
}
