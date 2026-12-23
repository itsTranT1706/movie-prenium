'use client';

import { useEffect, useState } from 'react';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts';
import { ArrowDownRight, ArrowUpRight, Clock, Download, Eye, Loader2, Repeat2, Users } from 'lucide-react';
import { analyticsService, PLATFORM_LABEL, type AnalyticsRange, type AnalyticsReport, type Kpi } from '@/features/admin/analytics/api/analytics.service';
import { downloadCsv } from '@/features/admin/analytics/lib/csv';
import { AdminEmpty, AdminNotice, AdminPageHeader } from '@/features/admin/components/admin-ui';
import { AdminDataTable, SortableHeader, type ColumnDef } from '@/features/admin/components/admin-data-table';
import { Badge } from '@/features/admin/ui/badge';
import { Button } from '@/features/admin/ui/button';
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/features/admin/ui/card';
import {
    type ChartConfig,
    ChartContainer,
    ChartLegend,
    ChartLegendContent,
    ChartTooltip,
    ChartTooltipContent,
} from '@/features/admin/ui/chart';
import { Progress } from '@/features/admin/ui/progress';
import { ToggleGroup, ToggleGroupItem } from '@/features/admin/ui/toggle-group';
import { cn } from '@/shared/lib/utils';

type TopMovie = AnalyticsReport['topMovies'][number];

const RANGES: AnalyticsRange[] = [7, 30, 90];

const viewsConfig = {
    views: { label: 'Kỳ này', color: 'var(--ad-chart-1)' },
    previous: { label: 'Kỳ trước', color: 'oklch(0.556 0 0)' },
} satisfies ChartConfig;

const hourlyConfig = {
    views: { label: 'Lượt xem', color: 'var(--ad-chart-1)' },
} satisfies ChartConfig;

const nf = new Intl.NumberFormat('vi-VN');
const hoursFormat = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 1 });
const shortDate = (date: string) => date.slice(8, 10) + '/' + date.slice(5, 7);
const compact = new Intl.NumberFormat('vi-VN', { notation: 'compact', maximumFractionDigits: 1 });

function KpiCard({
    icon,
    title,
    kpi,
    format,
    caption,
}: {
    icon: React.ReactNode;
    title: string;
    kpi: Kpi;
    format: (value: number) => string;
    caption: string;
}) {
    const { value, change } = kpi;
    const up = (change ?? 0) >= 0;
    return (
        <Card>
            <CardHeader className="flex items-center gap-2">
                <div className="flex size-8 shrink-0 items-center justify-center rounded-sm bg-ad-primary/10 text-ad-primary">{icon}</div>
                <span className="font-admin-mono text-2xl font-semibold tabular-nums">{value === null ? '—' : format(value)}</span>
            </CardHeader>
            <CardContent className="flex flex-col gap-2">
                <span className="text-base font-semibold">{title}</span>
                <p className="flex items-center gap-2 text-sm">
                    {change !== null && (
                        <span className={cn('inline-flex items-center gap-0.5 font-admin-mono tabular-nums', up ? 'text-emerald-400' : 'text-ad-destructive')}>
                            {up ? <ArrowUpRight className="size-3.5" /> : <ArrowDownRight className="size-3.5" />}
                            {up ? '+' : ''}
                            {change.toFixed(1)}%
                        </span>
                    )}
                    <span className="text-ad-muted-foreground">{change === null ? `${caption} · chưa đủ dữ liệu kỳ trước` : caption}</span>
                </p>
            </CardContent>
        </Card>
    );
}

function ShareList({ items }: { items: { name: string; share: number }[] }) {
    if (items.length === 0) return <p className="text-sm text-ad-muted-foreground">Chưa có dữ liệu</p>;
    return (
        <ul className="space-y-4">
            {items.map((item) => (
                <li key={item.name} className="space-y-1.5">
                    <div className="flex items-center justify-between text-sm">
                        <span>{item.name}</span>
                        <span className="font-admin-mono tabular-nums text-ad-muted-foreground">{item.share.toFixed(0)}%</span>
                    </div>
                    <Progress value={item.share} />
                </li>
            ))}
        </ul>
    );
}

const topColumns: ColumnDef<TopMovie>[] = [
    {
        id: 'rank',
        header: '#',
        cell: ({ row }) => <span className="font-admin-mono tabular-nums text-ad-muted-foreground">{row.index + 1}</span>,
    },
    {
        accessorKey: 'title',
        header: ({ column }) => <SortableHeader column={column} title="Phim" />,
        cell: ({ row }) => <span className="font-medium">{row.original.title}</span>,
    },
    {
        accessorKey: 'mediaType',
        header: 'Loại',
        cell: ({ row }) => <Badge variant="secondary">{row.original.mediaType === 'TV' ? 'Phim bộ' : 'Phim lẻ'}</Badge>,
    },
    {
        accessorKey: 'views',
        header: ({ column }) => <SortableHeader column={column} title="Lượt xem" />,
        cell: ({ row }) => <span className="font-admin-mono tabular-nums">{nf.format(row.original.views)}</span>,
    },
    {
        accessorKey: 'hours',
        header: ({ column }) => <SortableHeader column={column} title="Giờ xem" />,
        cell: ({ row }) => <span className="font-admin-mono tabular-nums">{hoursFormat.format(row.original.hours)}</span>,
    },
    {
        accessorKey: 'completion',
        header: ({ column }) => <SortableHeader column={column} title="Xem hết" />,
        cell: ({ row }) => row.original.completion === null ? (
            <span className="text-ad-muted-foreground">—</span>
        ) : (
            <div className="flex w-36 items-center gap-2">
                <Progress value={row.original.completion} className="flex-1" />
                <span className="w-9 text-right font-admin-mono text-xs tabular-nums text-ad-muted-foreground">
                    {row.original.completion.toFixed(0)}%
                </span>
            </div>
        ),
    },
];

export default function AdminAnalyticsPage() {
    const [range, setRange] = useState<AnalyticsRange>(30);
    const [report, setReport] = useState<AnalyticsReport | null>(null);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        let stale = false;
        analyticsService.getReport(range).then((res) => {
            if (stale) return;
            if (res.success && res.data) {
                setReport(res.data);
                setError(null);
            } else {
                setError(res.error || 'Không tải được thống kê');
            }
        });
        return () => {
            stale = true;
        };
    }, [range]);

    const loading = report?.range !== range && !error;
    const rangeLabel = `${range} ngày qua`;

    const exportCsv = () => {
        if (!report) return;
        downloadCsv(`thong-ke-${report.range}-ngay.csv`, [
            ['Ngày', 'Lượt xem', 'Kỳ trước'],
            ...report.daily.map((d) => [d.date, d.views, d.previous]),
            [],
            ['Phim', 'Loại', 'Lượt xem', 'Giờ xem', 'Xem hết (%)'],
            ...report.topMovies.map((m) => [
                m.title,
                m.mediaType === 'TV' ? 'Phim bộ' : 'Phim lẻ',
                m.views,
                m.hours.toFixed(1),
                m.completion?.toFixed(0) ?? null,
            ]),
        ]);
    };

    return (
        <div className="space-y-6">
            <AdminPageHeader
                title="Thống kê"
                description="Lượt xem, thời lượng và nội dung được xem nhiều theo khoảng thời gian."
                actions={
                    <>
                        {loading && <Loader2 className="size-4 animate-spin text-ad-muted-foreground" aria-label="Đang tải" />}
                        <ToggleGroup
                            value={[String(range)]}
                            onValueChange={(v) => {
                                if (!v[0]) return;
                                setError(null);
                                setRange(Number(v[0]) as AnalyticsRange);
                            }}
                            variant="outline"
                            aria-label="Khoảng thời gian"
                        >
                            {RANGES.map((days) => (
                                <ToggleGroupItem key={days} value={String(days)}>
                                    {days} ngày
                                </ToggleGroupItem>
                            ))}
                        </ToggleGroup>
                        <Button variant="outline" onClick={exportCsv} disabled={!report?.collectingSince || loading}>
                            <Download />
                            Xuất CSV
                        </Button>
                    </>
                }
            />

            {error && (
                <AdminNotice tone="negative" title="Không tải được thống kê">
                    {error}
                </AdminNotice>
            )}

            {!report && !error && (
                <div className="flex items-center justify-center gap-2 py-24 text-sm text-ad-muted-foreground">
                    <Loader2 className="size-4 animate-spin" />
                    Đang tải thống kê
                </div>
            )}

            {report && !report.collectingSince && (
                <AdminEmpty title="Chưa có lượt xem nào được ghi" description="Hệ thống ghi từng lượt xem từ khi bật tính năng này. Lượt xem cũ không dựng lại được." />
            )}

            {report?.collectingSince && (
                <div className={cn('space-y-6 transition-opacity', loading && 'opacity-50')}>
                    <p className="text-sm text-ad-muted-foreground">
                        Dữ liệu thu thập từ ngày {new Date(report.collectingSince).toLocaleDateString('vi-VN')}.
                    </p>
                    <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
                        <KpiCard icon={<Eye className="size-4" />} title="Lượt xem" kpi={report.kpis.views} format={compact.format} caption="so với kỳ trước" />
                        <KpiCard icon={<Users className="size-4" />} title="Người xem" kpi={report.kpis.viewers} format={compact.format} caption="tài khoản khác nhau" />
                        <KpiCard icon={<Clock className="size-4" />} title="Thời gian xem TB" kpi={report.kpis.avgWatchedSeconds} format={(v) => `${Math.round(v / 60)} phút`} caption="mỗi lượt" />
                        <KpiCard icon={<Repeat2 className="size-4" />} title="Quay lại trong 7 ngày" kpi={report.kpis.returningRate} format={(v) => `${v.toFixed(0)}%`} caption="trên tổng người xem" />
                    </div>

                    <div className="grid gap-6 xl:grid-cols-3">
                        <Card className="xl:col-span-2">
                            <CardHeader>
                                <CardTitle>Lượt xem theo ngày</CardTitle>
                                <CardDescription>{rangeLabel}{report.daily[0]?.previous !== null && ', so với cùng kỳ trước đó'}</CardDescription>
                            </CardHeader>
                            <CardContent>
                                <ChartContainer config={viewsConfig} className="h-72 w-full">
                                    <AreaChart data={report.daily} margin={{ left: 0, right: 8, top: 8 }}>
                                        <defs>
                                            <linearGradient id="fillViews" x1="0" y1="0" x2="0" y2="1">
                                                <stop offset="5%" stopColor="var(--color-views)" stopOpacity={0.35} />
                                                <stop offset="95%" stopColor="var(--color-views)" stopOpacity={0} />
                                            </linearGradient>
                                        </defs>
                                        <CartesianGrid vertical={false} />
                                        <XAxis dataKey="date" tickLine={false} axisLine={false} tickMargin={8} minTickGap={24} tickFormatter={shortDate} />
                                        <YAxis tickLine={false} axisLine={false} width={44} tickFormatter={(v) => compact.format(v)} />
                                        <ChartTooltip content={<ChartTooltipContent indicator="line" labelFormatter={(label) => shortDate(String(label))} />} />
                                        {report.daily[0]?.previous !== null && (
                                            <Area dataKey="previous" type="monotone" stroke="var(--color-previous)" strokeDasharray="4 4" fill="none" strokeWidth={1.5} />
                                        )}
                                        <Area dataKey="views" type="monotone" stroke="var(--color-views)" fill="url(#fillViews)" strokeWidth={2} />
                                        <ChartLegend content={<ChartLegendContent />} />
                                    </AreaChart>
                                </ChartContainer>
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader>
                                <CardTitle>Giờ cao điểm</CardTitle>
                                <CardDescription>Lượt xem trung bình theo giờ trong ngày</CardDescription>
                            </CardHeader>
                            <CardContent>
                                <ChartContainer config={hourlyConfig} className="h-72 w-full">
                                    <BarChart data={report.hourly.map((h) => ({ hour: `${String(h.hour).padStart(2, '0')}h`, views: h.views }))} margin={{ left: 0, right: 0, top: 8 }}>
                                        <CartesianGrid vertical={false} />
                                        <XAxis dataKey="hour" tickLine={false} axisLine={false} tickMargin={8} interval={3} />
                                        <YAxis hide domain={[0, 'dataMax']} />
                                        <ChartTooltip cursor={false} content={<ChartTooltipContent hideIndicator />} />
                                        <Bar dataKey="views" fill="var(--color-views)" radius={[3, 3, 0, 0]} />
                                    </BarChart>
                                </ChartContainer>
                            </CardContent>
                        </Card>
                    </div>

                    <div className="grid gap-6 xl:grid-cols-3">
                        <Card className="py-0 xl:col-span-2">
                            <CardHeader className="pt-6">
                                <CardTitle>Phim xem nhiều nhất</CardTitle>
                                <CardDescription>{rangeLabel}</CardDescription>
                                <CardAction>
                                    <Badge variant="secondary" className="font-admin-mono tabular-nums">
                                        {report.topMovies.length} phim
                                    </Badge>
                                </CardAction>
                            </CardHeader>
                            <AdminDataTable data={report.topMovies} columns={topColumns} pageSize={8} unit="phim" />
                        </Card>

                        <div className="grid gap-6">
                            <Card>
                                <CardHeader>
                                    <CardTitle>Thể loại</CardTitle>
                                    <CardDescription>Tỉ lệ lượt xem, phim nhiều thể loại tính cho từng thể loại</CardDescription>
                                </CardHeader>
                                <CardContent>
                                    <ShareList items={report.genres} />
                                </CardContent>
                            </Card>
                            <Card>
                                <CardHeader>
                                    <CardTitle>Thiết bị</CardTitle>
                                    <CardDescription>Tỉ lệ lượt xem</CardDescription>
                                </CardHeader>
                                <CardContent>
                                    <ShareList items={report.platforms.map((p) => ({ name: PLATFORM_LABEL[p.platform] ?? p.platform, share: p.share }))} />
                                </CardContent>
                            </Card>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
