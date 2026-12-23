'use client';

import React, { useEffect, useState, useTransition } from 'react';
import { cronLogsService, CronJobLog } from '@/features/admin/cron-logs/api/cron-logs.service';
import { Play, RefreshCw, Loader2, ChevronRight, Activity, ListChecks, Clapperboard, BellRing, type LucideIcon } from 'lucide-react';
import { cn } from '@/shared/lib/utils';
import {
    AdminEmpty,
    AdminModal,
    AdminNotice,
    AdminPageHeader,
    StatusLabel,
    type AdminTone,
} from '@/features/admin/components/admin-ui';
import { AdminDataTable, SortableHeader, type ColumnDef } from '@/features/admin/components/admin-data-table';
import { Button } from '@/features/admin/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/features/admin/ui/card';

const STATUS_TEXT: Record<string, { tone: AdminTone; label: string }> = {
    SUCCESS: { tone: 'positive', label: 'Thành công' },
    FAILED: { tone: 'negative', label: 'Lỗi' },
    RUNNING: { tone: 'running', label: 'Đang chạy' },
};

function JobStatus({ status }: { status: string }) {
    const s = STATUS_TEXT[status] ?? STATUS_TEXT.RUNNING;
    return <StatusLabel tone={s.tone}>{s.label}</StatusLabel>;
}

/** Statistics card after AdminCN statistics-card-01. */
function StatCard({ icon: Icon, label, value, caption }: { icon: LucideIcon; label: string; value: React.ReactNode; caption: React.ReactNode }) {
    return (
        <Card>
            <CardHeader className="flex items-center gap-2">
                <div className="flex size-8 shrink-0 items-center justify-center rounded-sm bg-ad-primary/10 text-ad-primary">
                    <Icon className="size-4" />
                </div>
                <span className="font-admin-mono text-2xl font-semibold tabular-nums">{value}</span>
            </CardHeader>
            <CardContent className="flex flex-col gap-1">
                <span className="text-sm font-medium">{label}</span>
                <span className="text-xs text-ad-muted-foreground">{caption}</span>
            </CardContent>
        </Card>
    );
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
    // Bảng còn có job sao lưu và đồng bộ diễn viên; hai số này chỉ tính job quét phim.
    const movieLogs = logs.filter(l => l.jobName === 'MovieSyncCron');
    const totalProcessed = movieLogs.reduce((sum, l) => sum + (l.processedCount || 0), 0);
    const totalAlerts = movieLogs.reduce((sum, l) => sum + (l.alertCount || 0), 0);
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

    const expandedLog = logs.find((l) => l.id === expandedLogId) ?? null;

    const columns: ColumnDef<CronJobLog>[] = [
        {
            accessorKey: 'startedAt',
            header: ({ column }) => <SortableHeader column={column} title="Bắt đầu" />,
            cell: ({ row }) => (
                <span className="font-admin-mono whitespace-nowrap tabular-nums">{formatDate(row.original.startedAt)}</span>
            ),
        },
        {
            accessorKey: 'jobName',
            header: 'Tiến trình',
            cell: ({ row }) => <span className="font-admin-mono text-ad-muted-foreground">{row.original.jobName}</span>,
        },
        {
            accessorKey: 'status',
            header: 'Trạng thái',
            cell: ({ row }) => <JobStatus status={row.original.status} />,
        },
        {
            accessorKey: 'durationMs',
            header: ({ column }) => (
                <div className="flex justify-end">
                    <SortableHeader column={column} title="Thời lượng" />
                </div>
            ),
            cell: ({ row }) => (
                <span className="block text-right font-admin-mono tabular-nums text-ad-muted-foreground">
                    {formatDuration(row.original.durationMs)}
                </span>
            ),
        },
        {
            accessorKey: 'processedCount',
            header: () => <span className="block text-right">Đã xử lý</span>,
            cell: ({ row }) => <span className="block text-right font-admin-mono tabular-nums">{row.original.processedCount}</span>,
        },
        {
            accessorKey: 'alertCount',
            header: () => <span className="block text-right">Thông báo</span>,
            cell: ({ row }) => <span className="block text-right font-admin-mono tabular-nums">{row.original.alertCount}</span>,
        },
        {
            id: 'detail',
            header: () => <span className="sr-only">Chi tiết</span>,
            cell: ({ row }) =>
                row.original.status === 'FAILED' ? (
                    <div className="flex justify-end">
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setExpandedLogId(row.original.id)}
                            aria-label="Xem chi tiết lỗi"
                        >
                            Chi tiết
                            <ChevronRight />
                        </Button>
                    </div>
                ) : null,
        },
    ];

    return (
        <div className="space-y-6 pb-12">
            <AdminPageHeader
                title="Cron job"
                description="Lịch sử đồng bộ phim, đồng bộ diễn viên và sao lưu cơ sở dữ liệu."
                actions={
                    <>
                        <Button variant="outline" onClick={() => fetchLogs()} disabled={loading || syncing}>
                            <RefreshCw className={cn(loading && 'animate-spin')} />
                            Tải lại
                        </Button>
                        <Button onClick={handleForceSync} disabled={syncing || loading}>
                            {syncing ? <Loader2 className="animate-spin" /> : <Play />}
                            {syncing ? 'Đang quét phim' : 'Quét phim ngay'}
                        </Button>
                    </>
                }
            />

            {error && <AdminNotice tone="negative" title="Đã xảy ra lỗi">{error}</AdminNotice>}

            {syncResult && (
                <AdminNotice tone="positive" title="Đã quét xong" onClose={() => setSyncResult(null)}>
                    Đã quét <span className="font-admin-mono tabular-nums text-ad-foreground">{syncResult.processed}</span> phim và gửi thông báo tập mới cho{' '}
                    <span className="font-admin-mono tabular-nums text-ad-foreground">{syncResult.alerts}</span> phim bộ.
                </AdminNotice>
            )}

            <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
                <Card>
                    <CardHeader className="flex items-center gap-2">
                        <div className="flex size-8 shrink-0 items-center justify-center rounded-sm bg-ad-primary/10 text-ad-primary">
                            <Activity className="size-4" />
                        </div>
                        {latestLog ? <JobStatus status={latestLog.status} /> : <span className="text-sm text-ad-muted-foreground">Chưa có dữ liệu</span>}
                    </CardHeader>
                    <CardContent className="flex flex-col gap-1">
                        <span className="text-sm font-medium">Lượt gần nhất</span>
                        <span className="font-admin-mono text-xs tabular-nums text-ad-muted-foreground">
                            {latestLog ? formatDate(latestLog.startedAt) : 'Chưa có lượt chạy'}
                        </span>
                    </CardContent>
                </Card>
                <StatCard
                    icon={ListChecks}
                    label="Số lượt chạy"
                    value={totalExecutions}
                    caption={
                        <span className="font-admin-mono tabular-nums">
                            {successExecutions} thành công · {failedExecutions} lỗi
                        </span>
                    }
                />
                <StatCard icon={Clapperboard} label="Phim đã quét" value={totalProcessed.toLocaleString('vi-VN')} caption="Cộng dồn các lượt bên dưới" />
                <StatCard icon={BellRing} label="Thông báo tập mới" value={totalAlerts.toLocaleString('vi-VN')} caption="Gửi tới người bật chuông" />
            </div>

            <Card className="gap-0 pb-0">
                <CardHeader className="border-b pb-4">
                    <CardTitle>Lịch sử chạy</CardTitle>
                    <CardDescription>50 lượt gần nhất. Bấm “Chi tiết” ở lượt lỗi để xem nguyên nhân.</CardDescription>
                </CardHeader>

                {loading ? (
                    <div className="flex items-center justify-center gap-2 py-16 text-sm text-ad-muted-foreground">
                        <Loader2 className="size-4 animate-spin" />
                        Đang tải lịch sử
                    </div>
                ) : logs.length === 0 ? (
                    <div className="p-6">
                        <AdminEmpty title="Chưa có lượt chạy nào" />
                    </div>
                ) : (
                    <AdminDataTable data={logs} columns={columns} getRowId={(l) => l.id} unit="lượt chạy" />
                )}
            </Card>

            <AdminModal
                open={expandedLog !== null}
                onClose={() => setExpandedLogId(null)}
                title="Chi tiết lỗi"
                description={
                    expandedLog ? (
                        <span className="font-admin-mono tabular-nums">
                            {expandedLog.jobName} · {formatDate(expandedLog.startedAt)}
                        </span>
                    ) : undefined
                }
                size="lg"
            >
                <pre className="rounded-lg bg-ad-muted/50 p-4 font-admin-mono text-xs leading-5 break-all whitespace-pre-wrap text-ad-foreground ring-1 ring-ad-foreground/10">
                    {expandedLog?.errorMessage || 'Không có chi tiết lỗi'}
                </pre>
            </AdminModal>
        </div>
    );
}
