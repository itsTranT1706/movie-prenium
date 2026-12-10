'use client';

import React, { useEffect, useState, useTransition } from 'react';
import { cronLogsService, CronJobLog } from '@/features/admin/cron-logs/api/cron-logs.service';
import { Play, RefreshCw, Loader2, ChevronDown } from 'lucide-react';
import { cn } from '@/shared/lib/utils';
import {
    AdminEmpty,
    AdminNotice,
    AdminPageHeader,
    AdminStat,
    StatusLabel,
    adminButton,
    adminSurface,
    type AdminTone,
} from '@/features/admin/components/admin-ui';

const STATUS_TEXT: Record<string, { tone: AdminTone; label: string }> = {
    SUCCESS: { tone: 'positive', label: 'Thành công' },
    FAILED: { tone: 'negative', label: 'Lỗi' },
    RUNNING: { tone: 'running', label: 'Đang chạy' },
};

function JobStatus({ status }: { status: string }) {
    const s = STATUS_TEXT[status] ?? STATUS_TEXT.RUNNING;
    return <StatusLabel tone={s.tone}>{s.label}</StatusLabel>;
}

export default function AdminCronLogsPage() {
    const [logs, setLogs] = useState<CronJobLog[]>([]);
    const [loading, setLoading] = useState(true);
    const [syncing, setSyncing] = useState(false);
    const [syncResult, setSyncResult] = useState<{ processed: number; alerts: number } | null>(null);
    const [expandedLogId, setExpandedLogId] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);

    // Dùng React transition để tối ưu hóa việc chuyển trang/render
    const [, startTransition] = useTransition();

    const fetchLogs = async (silent = false) => {
        if (!silent) setLoading(true);
        setError(null);
        try {
            const response = await cronLogsService.getLogs();
            if (response.success && response.data) {
                setLogs(response.data);
            } else {
                setError(response.error || 'Không thể lấy lịch sử logs');
            }
        } catch (err: any) {
            setError(err.message || 'Lỗi kết nối server');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchLogs();
    }, []);

    const handleForceSync = async () => {
        if (syncing) return;
        setSyncing(true);
        setSyncResult(null);
        setError(null);

        try {
            const response = await cronLogsService.forceSync();
            if (response.success && response.data) {
                setSyncResult({
                    processed: response.data.processed,
                    alerts: response.data.alerts
                });
                // Quét xong thành công thì tự động load lại danh sách logs ngay lập tức
                await fetchLogs(true);
            } else {
                setError(response.error || 'Kích hoạt quét phim thất bại');
            }
        } catch (err: any) {
            setError(err.message || 'Lỗi khi kích hoạt quét phim');
        } finally {
            setSyncing(false);
        }
    };

    // Tính toán các chỉ số thống kê
    const totalExecutions = logs.length;
    const successExecutions = logs.filter(l => l.status === 'SUCCESS').length;
    const failedExecutions = logs.filter(l => l.status === 'FAILED').length;
    const totalProcessed = logs.reduce((sum, l) => sum + (l.processedCount || 0), 0);
    const totalAlerts = logs.reduce((sum, l) => sum + (l.alertCount || 0), 0);
    const latestLog = logs[0] || null;

    const formatDuration = (ms: number | null) => {
        if (ms === null) return '-';
        if (ms < 1000) return `${ms}ms`;
        return `${(ms / 1000).toFixed(2)}s`;
    };

    const formatDate = (dateStr: string) => {
        const date = new Date(dateStr);
        return date.toLocaleString('vi-VN', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            day: '2-digit',
            month: '2-digit',
            year: 'numeric'
        });
    };

    return (
        <div className="space-y-8 pb-12">
            <AdminPageHeader
                title="Cron job"
                description="Lịch sử đồng bộ phim mới từ KKPhim và các thông báo tập mới đã gửi."
                actions={
                    <>
                        <button onClick={() => fetchLogs()} disabled={loading || syncing} className={adminButton.secondary}>
                            <RefreshCw className={cn('w-4 h-4 text-admin-muted', loading && 'animate-spin')} strokeWidth={1.5} />
                            Tải lại
                        </button>
                        <button onClick={handleForceSync} disabled={syncing || loading} className={adminButton.primary}>
                            {syncing ? (
                                <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.5} />
                            ) : (
                                <Play className="w-4 h-4" strokeWidth={1.5} />
                            )}
                            {syncing ? 'Đang quét phim' : 'Quét phim ngay'}
                        </button>
                    </>
                }
            />

            {error && <AdminNotice tone="negative" title="Đã xảy ra lỗi">{error}</AdminNotice>}

            {syncResult && (
                <AdminNotice tone="positive" title="Đã quét xong" onClose={() => setSyncResult(null)}>
                    Đã quét <span className="font-admin-mono tabular-nums text-admin-text">{syncResult.processed}</span> phim và gửi thông báo tập mới cho{' '}
                    <span className="font-admin-mono tabular-nums text-admin-text">{syncResult.alerts}</span> phim bộ.
                </AdminNotice>
            )}

            <section className={cn(adminSurface.panel, 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-admin-line lg:divide-x')}>
                <div className="px-6 py-5 min-w-0">
                    <p className="text-sm text-admin-secondary">Lượt gần nhất</p>
                    <div className="mt-3 h-6 flex items-center">
                        {latestLog ? <JobStatus status={latestLog.status} /> : <span className="text-sm text-admin-muted">Chưa có dữ liệu</span>}
                    </div>
                    <p className="mt-2 text-xs text-admin-muted font-admin-mono tabular-nums">
                        {latestLog ? formatDate(latestLog.startedAt) : 'Chưa có lượt chạy'}
                    </p>
                </div>
                <div className="px-6 py-5">
                    <AdminStat
                        label="Số lượt chạy"
                        value={totalExecutions}
                        caption={
                            <span className="font-admin-mono tabular-nums">
                                {successExecutions} thành công · {failedExecutions} lỗi
                            </span>
                        }
                    />
                </div>
                <div className="px-6 py-5">
                    <AdminStat label="Phim đã quét" value={totalProcessed.toLocaleString('vi-VN')} caption="Cộng dồn các lượt bên dưới" />
                </div>
                <div className="px-6 py-5">
                    <AdminStat label="Thông báo tập mới" value={totalAlerts.toLocaleString('vi-VN')} caption="Gửi tới người bật chuông" />
                </div>
            </section>

            <section className={cn(adminSurface.panel, 'overflow-hidden')}>
                <div className="px-6 pt-5 pb-4">
                    <h2 className="text-base font-medium text-admin-text">Lịch sử chạy</h2>
                    <p className="mt-1 text-sm text-admin-muted">50 lượt gần nhất. Bấm vào lượt lỗi để xem chi tiết.</p>
                </div>

                {loading ? (
                    <div className="py-16 flex items-center justify-center gap-2 text-sm text-admin-muted border-t border-admin-line">
                        <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.5} />
                        Đang tải lịch sử
                    </div>
                ) : logs.length === 0 ? (
                    <div className="px-6 pb-6">
                        <AdminEmpty title="Chưa có lượt chạy nào" />
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full border-collapse">
                            <thead>
                                <tr className="border-t border-admin-line">
                                    <th className={cn(adminSurface.tableHead, 'pl-6')}>Bắt đầu</th>
                                    <th className={adminSurface.tableHead}>Tiến trình</th>
                                    <th className={adminSurface.tableHead}>Trạng thái</th>
                                    <th className={cn(adminSurface.tableHead, 'text-right')}>Thời lượng</th>
                                    <th className={cn(adminSurface.tableHead, 'text-right')}>Phim đã quét</th>
                                    <th className={cn(adminSurface.tableHead, 'text-right')}>Thông báo</th>
                                    <th className={cn(adminSurface.tableHead, 'w-14 pr-6')}><span className="sr-only">Chi tiết</span></th>
                                </tr>
                            </thead>
                            <tbody>
                                {logs.map((log) => {
                                    const isExpanded = expandedLogId === log.id;
                                    const isFailed = log.status === 'FAILED';

                                    return (
                                        <React.Fragment key={log.id}>
                                            <tr
                                                className={cn(adminSurface.row, isFailed && 'cursor-pointer')}
                                                onClick={() => {
                                                    if (log.status === 'FAILED') {
                                                        setExpandedLogId(isExpanded ? null : log.id);
                                                    }
                                                }}
                                            >
                                                <td className={cn(adminSurface.tableCell, 'pl-6 whitespace-nowrap font-admin-mono tabular-nums text-admin-text')}>
                                                    {formatDate(log.startedAt)}
                                                </td>
                                                <td className={cn(adminSurface.tableCell, 'font-admin-mono')}>{log.jobName}</td>
                                                <td className={adminSurface.tableCell}>
                                                    <JobStatus status={log.status} />
                                                </td>
                                                <td className={cn(adminSurface.tableCell, 'text-right font-admin-mono tabular-nums')}>
                                                    {formatDuration(log.durationMs)}
                                                </td>
                                                <td className={cn(adminSurface.tableCell, 'text-right font-admin-mono tabular-nums text-admin-text')}>
                                                    {log.processedCount}
                                                </td>
                                                <td className={cn(adminSurface.tableCell, 'text-right font-admin-mono tabular-nums text-admin-text')}>
                                                    {log.alertCount}
                                                </td>
                                                <td className={cn(adminSurface.tableCell, 'pr-6 text-right')}>
                                                    {isFailed && (
                                                        <button
                                                            className={cn(adminButton.icon, 'w-7 h-7')}
                                                            aria-label={isExpanded ? 'Ẩn chi tiết lỗi' : 'Xem chi tiết lỗi'}
                                                            aria-expanded={isExpanded}
                                                        >
                                                            <ChevronDown
                                                                className={cn('w-4 h-4 transition-transform duration-200 ease-admin', isExpanded && 'rotate-180')}
                                                                strokeWidth={1.5}
                                                            />
                                                        </button>
                                                    )}
                                                </td>
                                            </tr>

                                            {isFailed && isExpanded && (
                                                <tr>
                                                    <td colSpan={7} className="px-6 py-4 border-b border-admin-line bg-admin-page">
                                                        <div className="admin-rise-in">
                                                            <p className="text-xs text-admin-muted mb-2">Chi tiết lỗi</p>
                                                            <pre className="font-admin-mono text-xs leading-5 text-admin-secondary whitespace-pre-wrap break-all bg-admin-card border border-admin-line rounded-lg p-4">
                                                                {log.errorMessage || 'Không có chi tiết lỗi'}
                                                            </pre>
                                                        </div>
                                                    </td>
                                                </tr>
                                            )}
                                        </React.Fragment>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </section>
        </div>
    );
}
