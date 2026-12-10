'use client';

/**
 * Analytics screen (mockup). All figures below are sample data generated in the
 * browser; no API is called. Replace the MOCK_* sources when the backend exposes
 * daily/hourly view aggregates.
 */

import { useMemo, useState } from 'react';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts';
import { ArrowDownRight, ArrowUpRight, Clock, Download, Eye, Repeat2, Users } from 'lucide-react';
import { AdminPageHeader } from '@/features/admin/components/admin-ui';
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

type Range = '7' | '30' | '90';

/** Deterministic pseudo-random so the mockup does not jump between renders. */
function seeded(seed: number) {
    let s = seed;
    return () => {
        s = (s * 9301 + 49297) % 233280;
        return s / 233280;
    };
}

function buildDaily(days: number) {
    const rnd = seeded(days * 17);
    const today = new Date();
    return Array.from({ length: days }, (_, i) => {
        const d = new Date(today);
        d.setDate(today.getDate() - (days - 1 - i));
        const weekend = d.getDay() === 0 || d.getDay() === 6 ? 1.35 : 1;
        const views = Math.round((3200 + rnd() * 1400 + i * 22) * weekend);
        const previous = Math.round(views * (0.78 + rnd() * 0.18));
        return {
            date: d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' }),
            views,
            previous,
        };
    });
}

const MOCK_HOURLY = Array.from({ length: 24 }, (_, h) => {
    const curve = Math.exp(-((h - 21) ** 2) / 18) * 900 + Math.exp(-((h - 12) ** 2) / 10) * 300 + 60;
    return { hour: `${String(h).padStart(2, '0')}h`, views: Math.round(curve) };
});

type TopMovie = { rank: number; title: string; type: 'Phim lẻ' | 'Phim bộ'; views: number; hours: number; completion: number };

const MOCK_TOP: TopMovie[] = [
    { rank: 1, title: 'Sư huynh quá cẩn trọng', type: 'Phim bộ', views: 18420, hours: 9120, completion: 64 },
    { rank: 2, title: 'Cô giáo tiếng Anh', type: 'Phim bộ', views: 15210, hours: 7480, completion: 58 },
    { rank: 3, title: 'Dune: Part Two', type: 'Phim lẻ', views: 12980, hours: 28400, completion: 81 },
    { rank: 4, title: 'Solo Leveling', type: 'Phim bộ', views: 11760, hours: 4920, completion: 72 },
    { rank: 5, title: 'Inside Out 2', type: 'Phim lẻ', views: 9840, hours: 14100, completion: 88 },
    { rank: 6, title: 'Lật mặt 7', type: 'Phim lẻ', views: 8730, hours: 15300, completion: 79 },
    { rank: 7, title: 'Queen of Tears', type: 'Phim bộ', views: 8120, hours: 6210, completion: 61 },
    { rank: 8, title: 'Deadpool & Wolverine', type: 'Phim lẻ', views: 7650, hours: 13200, completion: 83 },
    { rank: 9, title: 'Frieren', type: 'Phim bộ', views: 6940, hours: 3880, completion: 69 },
    { rank: 10, title: 'Mai', type: 'Phim lẻ', views: 6210, hours: 11040, completion: 76 },
    { rank: 11, title: 'Lovely Runner', type: 'Phim bộ', views: 5980, hours: 4410, completion: 66 },
    { rank: 12, title: 'Godzilla x Kong', type: 'Phim lẻ', views: 5320, hours: 8650, completion: 74 },
];

const MOCK_GENRES = [
    { name: 'Hành động', share: 31 },
    { name: 'Tình cảm', share: 22 },
    { name: 'Anime', share: 18 },
    { name: 'Kinh dị', share: 12 },
    { name: 'Hài hước', share: 10 },
    { name: 'Khác', share: 7 },
];

const MOCK_DEVICES = [
    { name: 'Android app', share: 46 },
    { name: 'Web di động', share: 29 },
    { name: 'Web máy tính', share: 19 },
    { name: 'Smart TV', share: 6 },
];

const viewsConfig = {
    views: { label: 'Kỳ này', color: 'var(--ad-chart-1)' },
    previous: { label: 'Kỳ trước', color: 'oklch(0.556 0 0)' },
} satisfies ChartConfig;

const hourlyConfig = {
    views: { label: 'Lượt xem', color: 'var(--ad-chart-1)' },
} satisfies ChartConfig;

const nf = new Intl.NumberFormat('vi-VN');
const compact = new Intl.NumberFormat('vi-VN', { notation: 'compact', maximumFractionDigits: 1 });

function KpiCard({
    icon,
    title,
    value,
    change,
    caption,
}: {
    icon: React.ReactNode;
    title: string;
    value: string;
    change: number;
    caption: string;
}) {
    const up = change >= 0;
    return (
        <Card>
            <CardHeader className="flex items-center gap-2">
                <div className="flex size-8 shrink-0 items-center justify-center rounded-sm bg-ad-primary/10 text-ad-primary">{icon}</div>
                <span className="font-admin-mono text-2xl font-semibold tabular-nums">{value}</span>
            </CardHeader>
            <CardContent className="flex flex-col gap-2">
                <span className="text-base font-semibold">{title}</span>
                <p className="flex items-center gap-2 text-sm">
                    <span className={cn('inline-flex items-center gap-0.5 font-admin-mono tabular-nums', up ? 'text-emerald-400' : 'text-ad-destructive')}>
                        {up ? <ArrowUpRight className="size-3.5" /> : <ArrowDownRight className="size-3.5" />}
                        {up ? '+' : ''}
                        {change.toFixed(1)}%
                    </span>
                    <span className="text-ad-muted-foreground">{caption}</span>
                </p>
            </CardContent>
        </Card>
    );
}

function ShareList({ items }: { items: { name: string; share: number }[] }) {
    return (
        <ul className="space-y-4">
            {items.map((item) => (
                <li key={item.name} className="space-y-1.5">
                    <div className="flex items-center justify-between text-sm">
                        <span>{item.name}</span>
                        <span className="font-admin-mono tabular-nums text-ad-muted-foreground">{item.share}%</span>
                    </div>
                    <Progress value={item.share} />
                </li>
            ))}
        </ul>
    );
}

const topColumns: ColumnDef<TopMovie>[] = [
    {
        accessorKey: 'rank',
        header: '#',
        cell: ({ row }) => <span className="font-admin-mono tabular-nums text-ad-muted-foreground">{row.original.rank}</span>,
    },
    {
        accessorKey: 'title',
        header: ({ column }) => <SortableHeader column={column} title="Phim" />,
        cell: ({ row }) => <span className="font-medium">{row.original.title}</span>,
    },
    {
        accessorKey: 'type',
        header: 'Loại',
        cell: ({ row }) => <Badge variant="secondary">{row.original.type}</Badge>,
    },
    {
        accessorKey: 'views',
        header: ({ column }) => <SortableHeader column={column} title="Lượt xem" />,
        cell: ({ row }) => <span className="font-admin-mono tabular-nums">{nf.format(row.original.views)}</span>,
    },
    {
        accessorKey: 'hours',
        header: ({ column }) => <SortableHeader column={column} title="Giờ xem" />,
        cell: ({ row }) => <span className="font-admin-mono tabular-nums">{nf.format(row.original.hours)}</span>,
    },
    {
        accessorKey: 'completion',
        header: ({ column }) => <SortableHeader column={column} title="Xem hết" />,
        cell: ({ row }) => (
            <div className="flex w-36 items-center gap-2">
                <Progress value={row.original.completion} className="flex-1" />
                <span className="w-9 text-right font-admin-mono text-xs tabular-nums text-ad-muted-foreground">
                    {row.original.completion}%
                </span>
            </div>
        ),
    },
];

export default function AdminAnalyticsPage() {
    const [range, setRange] = useState<Range>('30');
    const daily = useMemo(() => buildDaily(Number(range)), [range]);

    const totals = useMemo(() => {
        const views = daily.reduce((s, d) => s + d.views, 0);
        const previous = daily.reduce((s, d) => s + d.previous, 0);
        return { views, change: ((views - previous) / previous) * 100 };
    }, [daily]);

    const rangeLabel = `${range} ngày qua`;

    return (
        <div className="space-y-6">
            <AdminPageHeader
                title="Thống kê"
                description="Lượt xem, thời lượng và nội dung được xem nhiều theo khoảng thời gian."
                actions={
                    <>
                        <Badge variant="outline" className="h-7 px-2.5 text-ad-muted-foreground">
                            Dữ liệu mẫu
                        </Badge>
                        <ToggleGroup
                            value={[range]}
                            onValueChange={(v) => v[0] && setRange(v[0] as Range)}
                            variant="outline"
                            aria-label="Khoảng thời gian"
                        >
                            <ToggleGroupItem value="7">7 ngày</ToggleGroupItem>
                            <ToggleGroupItem value="30">30 ngày</ToggleGroupItem>
                            <ToggleGroupItem value="90">90 ngày</ToggleGroupItem>
                        </ToggleGroup>
                        <Button variant="outline" disabled>
                            <Download />
                            Xuất CSV
                        </Button>
                    </>
                }
            />

            <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
                <KpiCard icon={<Eye className="size-4" />} title="Lượt xem" value={compact.format(totals.views)} change={totals.change} caption="so với kỳ trước" />
                <KpiCard icon={<Users className="size-4" />} title="Người xem" value={compact.format(totals.views * 0.31)} change={8.4} caption="tài khoản khác nhau" />
                <KpiCard icon={<Clock className="size-4" />} title="Thời gian xem TB" value="47 phút" change={-2.1} caption="mỗi lượt" />
                <KpiCard icon={<Repeat2 className="size-4" />} title="Quay lại trong 7 ngày" value="38%" change={3.6} caption="người xem cũ" />
            </div>

            <div className="grid gap-6 xl:grid-cols-3">
                <Card className="xl:col-span-2">
                    <CardHeader>
                        <CardTitle>Lượt xem theo ngày</CardTitle>
                        <CardDescription>{rangeLabel}, so với cùng kỳ trước đó</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <ChartContainer config={viewsConfig} className="h-72 w-full">
                            <AreaChart data={daily} margin={{ left: 0, right: 8, top: 8 }}>
                                <defs>
                                    <linearGradient id="fillViews" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="var(--color-views)" stopOpacity={0.35} />
                                        <stop offset="95%" stopColor="var(--color-views)" stopOpacity={0} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid vertical={false} />
                                <XAxis dataKey="date" tickLine={false} axisLine={false} tickMargin={8} minTickGap={24} />
                                <YAxis tickLine={false} axisLine={false} width={44} tickFormatter={(v) => compact.format(v)} />
                                <ChartTooltip content={<ChartTooltipContent indicator="line" />} />
                                <Area dataKey="previous" type="monotone" stroke="var(--color-previous)" strokeDasharray="4 4" fill="none" strokeWidth={1.5} />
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
                            <BarChart data={MOCK_HOURLY} margin={{ left: 0, right: 0, top: 8 }}>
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
                                {MOCK_TOP.length} phim
                            </Badge>
                        </CardAction>
                    </CardHeader>
                    <AdminDataTable data={MOCK_TOP} columns={topColumns} pageSize={8} unit="phim" />
                </Card>

                <div className="grid gap-6">
                    <Card>
                        <CardHeader>
                            <CardTitle>Thể loại</CardTitle>
                            <CardDescription>Tỉ lệ giờ xem</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <ShareList items={MOCK_GENRES} />
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader>
                            <CardTitle>Thiết bị</CardTitle>
                            <CardDescription>Tỉ lệ lượt xem</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <ShareList items={MOCK_DEVICES} />
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    );
}
