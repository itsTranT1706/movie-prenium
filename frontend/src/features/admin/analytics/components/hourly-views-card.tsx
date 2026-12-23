'use client';

import { useEffect, useState } from 'react';
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts';
import { Loader2 } from 'lucide-react';
import { AdminEmpty } from '@/features/admin/components/admin-ui';
import { Badge } from '@/features/admin/ui/badge';
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/features/admin/ui/card';
import { type ChartConfig, ChartContainer, ChartTooltip, ChartTooltipContent } from '@/features/admin/ui/chart';
import { analyticsService, type HourlyViews } from '../api/analytics.service';

const config = { views: { label: 'Lượt xem', color: 'var(--ad-chart-1)' } } satisfies ChartConfig;

/** Views per hour today (Vietnam time), for the overview screen. */
export function HourlyViewsCard() {
    const [data, setData] = useState<HourlyViews | null>(null);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        analyticsService.getHourly().then((res) => {
            if (res.success && res.data) setData(res.data);
            else setError(res.error || 'Lỗi kết nối server');
        });
    }, []);

    const total = data?.hours.reduce((sum, h) => sum + h.views, 0) ?? 0;

    return (
        <Card className="lg:col-span-2">
            <CardHeader>
                <CardTitle>Lượt xem theo giờ</CardTitle>
                <CardDescription>Hôm nay, 00:00 tới 23:59</CardDescription>
                {total > 0 && (
                    <CardAction>
                        <Badge variant="secondary" className="font-admin-mono tabular-nums">
                            {total.toLocaleString('vi-VN')} lượt
                        </Badge>
                    </CardAction>
                )}
            </CardHeader>
            <CardContent>
                {data && total > 0 ? (
                    <ChartContainer config={config} className="h-60 w-full">
                        <BarChart data={data.hours.map((h) => ({ hour: `${String(h.hour).padStart(2, '0')}h`, views: h.views }))} margin={{ left: 0, right: 0, top: 8 }}>
                            <CartesianGrid vertical={false} />
                            <XAxis dataKey="hour" tickLine={false} axisLine={false} tickMargin={8} interval={2} />
                            <YAxis tickLine={false} axisLine={false} width={36} allowDecimals={false} />
                            <ChartTooltip cursor={false} content={<ChartTooltipContent hideIndicator />} />
                            <Bar dataKey="views" fill="var(--color-views)" radius={[3, 3, 0, 0]} />
                        </BarChart>
                    </ChartContainer>
                ) : (
                    <div className="flex h-60 flex-col items-center justify-center">
                        {error ? (
                            <AdminEmpty title="Không tải được biểu đồ" description={error} />
                        ) : !data ? (
                            <Loader2 className="size-4 animate-spin text-ad-muted-foreground" />
                        ) : (
                            <AdminEmpty
                                title="Hôm nay chưa có lượt xem nào được ghi"
                                description={data.collectingSince ? undefined : 'Biểu đồ có dữ liệu từ khi hệ thống bắt đầu ghi từng lượt xem.'}
                            />
                        )}
                    </div>
                )}
            </CardContent>
        </Card>
    );
}
