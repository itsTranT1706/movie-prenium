'use client';

import { useEffect, useState } from 'react';
import { Radio } from 'lucide-react';
import { StatusDot } from '@/features/admin/components/admin-ui';
import { Card, CardContent, CardHeader } from '@/features/admin/ui/card';
import { analyticsService, PLATFORM_LABEL, type OnlineReport } from '../api/analytics.service';

const REFRESH_MS = 30_000;

/** Accounts using the site now. Refreshes every 30 seconds while the tab is visible. */
export function OnlineCard() {
    const [data, setData] = useState<OnlineReport | null>(null);
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        const load = () => {
            if (document.hidden) return;
            analyticsService.getOnline().then((res) => {
                const report = res.success && res.data ? res.data : null;
                // On failure the figure is cleared: an old count must not look live.
                setData(report);
                setFailed(!report);
            });
        };
        load();
        const timer = setInterval(load, REFRESH_MS);
        document.addEventListener('visibilitychange', load);
        return () => {
            clearInterval(timer);
            document.removeEventListener('visibilitychange', load);
        };
    }, []);

    const devices = data?.platforms.map((p) => `${PLATFORM_LABEL[p.platform] ?? p.platform}: ${p.count}`).join(' · ');

    return (
        <Card title={devices || undefined}>
            <CardHeader className="flex items-center gap-2">
                <div className="flex size-8 shrink-0 items-center justify-center rounded-sm bg-ad-primary/10 text-ad-primary">
                    <Radio className="size-4" />
                </div>
                <span className="font-admin-mono text-2xl font-semibold tabular-nums">{data ? data.online.toLocaleString('vi-VN') : '—'}</span>
                {data && data.online > 0 && <StatusDot tone="positive" className="ml-auto" />}
            </CardHeader>
            <CardContent className="flex flex-col gap-1">
                <span className="text-sm font-medium">Đang online</span>
                <span className="text-xs text-ad-muted-foreground">
                    {failed
                        ? 'Không tải được'
                        : data
                          ? `${data.watching.toLocaleString('vi-VN')} đang xem phim · trong ${data.windowMinutes} phút qua`
                          : 'Đang tải'}
                </span>
            </CardContent>
        </Card>
    );
}
