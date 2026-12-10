'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { Send, Loader2 } from 'lucide-react';
import { cn } from '@/shared/lib/utils';
import { apiClient } from '@/shared/lib/api';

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

function StatFigure({ stat, loading }: { stat: Stat; loading: boolean }) {
    const period = periodLabel(stat.change);
    const isKey = stat.name === KEY_STAT_NAME;
    return (
        <div className="px-5 py-5 first:pl-6 min-w-0">
            <div className="flex items-center gap-2 text-sm text-admin-secondary">
                {isKey && <span className="w-1.5 h-1.5 rounded-full bg-admin-accent" aria-hidden />}
                <span className="truncate">{stat.name}</span>
            </div>
            <p
                className={cn(
                    'mt-3 font-admin-mono text-[28px] leading-none font-medium tabular-nums',
                    loading ? 'text-admin-muted' : 'text-admin-text'
                )}
            >
                {loading ? '—' : stat.value}
            </p>
            <p className="mt-2 h-4 text-xs text-admin-muted">{period}</p>
        </div>
    );
}

function StatPanel({ title, stats, loading, columns }: { title: string; stats: Stat[]; loading: boolean; columns: string }) {
    return (
        <section className="bg-admin-card border border-admin-line rounded-2xl">
            <h2 className="px-6 pt-5 text-sm text-admin-muted">{title}</h2>
            <div className={cn('grid divide-admin-line', columns)}>
                {stats.map((stat) => (
                    <StatFigure key={stat.name} stat={stat} loading={loading} />
                ))}
            </div>
        </section>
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
            className="space-y-8"
        >
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                    <h1 className="text-[32px] leading-tight font-medium text-admin-text">Tổng quan</h1>
                    <p className="mt-2 text-sm text-admin-secondary">
                        <span className="first-letter:uppercase inline-block">{today}</span>
                        <span className="text-admin-muted"> · số liệu làm mới mỗi 5 phút</span>
                    </p>
                </div>

                <div className="flex flex-col sm:items-end gap-2">
                    <button
                        onClick={handleTriggerBackup}
                        disabled={isBackingUp}
                        className="h-9 inline-flex items-center justify-center gap-2 px-4 rounded-lg bg-admin-raised border border-admin-line text-sm text-admin-text hover:bg-[#2a2a2d] active:scale-[0.98] transition-[background-color,transform] duration-150 ease-admin disabled:opacity-50 disabled:cursor-not-allowed shrink-0 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-admin-secondary"
                    >
                        {isBackingUp ? (
                            <>
                                <Loader2 className="w-4 h-4 animate-spin text-admin-muted" strokeWidth={1.5} />
                                <span>Đang sao lưu</span>
                            </>
                        ) : (
                            <>
                                <Send className="w-4 h-4 text-admin-muted" strokeWidth={1.5} />
                                <span>Sao lưu DB sang Telegram</span>
                            </>
                        )}
                    </button>
                    {backupStatus && (
                        <p className="flex items-center gap-2 text-xs text-admin-secondary">
                            <span
                                className={cn(
                                    'w-1.5 h-1.5 rounded-full',
                                    backupStatus.type === 'success' ? 'bg-admin-positive' : 'bg-admin-negative'
                                )}
                                aria-hidden
                            />
                            {backupStatus.message}
                        </p>
                    )}
                </div>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-1 2xl:grid-cols-[minmax(0,4fr)_minmax(0,3fr)] gap-4">
                <StatPanel
                    title="Lượt xem"
                    stats={viewStats}
                    loading={isLoadingStats}
                    columns="grid-cols-2 md:grid-cols-4 md:divide-x"
                />
                <StatPanel
                    title="Kho phim và người dùng"
                    stats={libraryStats}
                    loading={isLoadingStats}
                    columns="grid-cols-2 md:grid-cols-3 md:divide-x"
                />
            </div>

            {/* Views over time + recent activity */}
            <div className="grid grid-cols-1 lg:grid-cols-3 lg:items-start gap-4">
                <section className="lg:col-span-2 bg-admin-card border border-admin-line rounded-2xl p-6">
                    <div className="flex items-start justify-between gap-4">
                        <div>
                            <h2 className="text-base font-medium text-admin-text">Lượt xem theo giờ</h2>
                            <p className="mt-1 text-sm text-admin-muted">Hôm nay, 00:00 tới 23:59</p>
                        </div>
                        <span className="text-xs text-admin-muted">Chưa có dữ liệu</span>
                    </div>

                    <div className="mt-6 h-60 rounded-xl border border-dashed border-admin-line flex flex-col items-center justify-center gap-1 px-6 text-center">
                        <p className="text-sm text-admin-secondary">Backend chưa ghi lượt xem theo giờ</p>
                        <p className="text-sm text-admin-muted max-w-sm">
                            Biểu đồ sẽ hiện ở đây khi có dữ liệu theo giờ. Tổng theo ngày, tháng, năm đã có ở trên.
                        </p>
                    </div>
                </section>

                <section className="bg-admin-card border border-admin-line rounded-2xl p-6 flex flex-col">
                    <h2 className="text-base font-medium text-admin-text">Hoạt động gần đây</h2>

                    <ul className="mt-4 divide-y divide-admin-line">
                        {isLoadingStats ? (
                            <li className="py-3 text-sm text-admin-muted">Đang tải</li>
                        ) : displayActivities.length > 0 ? (
                            displayActivities.map((activity, i) => {
                                const tone = activityTone(activity.color);
                                return (
                                    <li key={i} className="py-3 flex gap-3">
                                        <span
                                            className={cn(
                                                'mt-[7px] w-1.5 h-1.5 rounded-full shrink-0',
                                                tone === 'positive' && 'bg-admin-positive',
                                                tone === 'negative' && 'bg-admin-negative',
                                                tone === 'running' && 'bg-admin-accent',
                                                tone === 'neutral' && 'bg-admin-muted'
                                            )}
                                            aria-hidden
                                        />
                                        <div className="min-w-0">
                                            <p className="text-sm text-admin-secondary line-clamp-2">
                                                <span className="text-admin-text">{activity.user}</span> {activity.action}
                                            </p>
                                            <p className="mt-1 font-admin-mono text-xs text-admin-muted tabular-nums">
                                                {relativeTime(activity.time)}
                                            </p>
                                        </div>
                                    </li>
                                );
                            })
                        ) : (
                            <li className="py-3 text-sm text-admin-muted">Chưa có hoạt động nào gần đây</li>
                        )}
                    </ul>

                    <button className="mt-4 h-9 w-full rounded-lg border border-admin-line text-sm text-admin-secondary hover:text-admin-text hover:bg-admin-raised transition-colors duration-150 ease-admin focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-admin-secondary">
                        Xem tất cả nhật ký
                    </button>
                </section>
            </div>
        </motion.div>
    );
}
