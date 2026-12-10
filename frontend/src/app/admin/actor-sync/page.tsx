'use client';

import React, { useState } from 'react';
import { Play, Trash2, Loader2 } from 'lucide-react';
import {
    AdminNotice,
    AdminPageHeader,
    AdminStat,
    StatusLabel,
} from '@/features/admin/components/admin-ui';
import { Button } from '@/features/admin/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/features/admin/ui/card';
import { Field, FieldDescription, FieldLabel } from '@/features/admin/ui/field';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/features/admin/ui/select';

const PAGE_ITEMS = [1, 2, 3, 4, 5].map((page) => ({ value: page, label: `${page} trang (${page * 20} diễn viên)` }));
import BaseApiClient from '@/shared/lib/api/base-client';

interface SyncResult {
    processedActors: number;
    linkedMovies: number;
}

class ActorSyncApiClient extends BaseApiClient {
    async syncActors(pages: number) {
        return this.request<SyncResult>(`/movies/sync/actors?pages=${pages}`);
    }

    async cleanActors() {
        return this.request<any>('/movies/sync/actors/clean');
    }
}

const actorSyncApi = new ActorSyncApiClient();

export default function AdminActorSyncPage() {
    const [pagesToSync, setPagesToSync] = useState(1);
    const [syncing, setSyncing] = useState(false);
    const [cleaning, setCleaning] = useState(false);
    const [syncResult, setSyncResult] = useState<SyncResult | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [cleanMessage, setCleanMessage] = useState<string | null>(null);

    const handleSyncActors = async () => {
        if (syncing || cleaning) return;
        setSyncing(true);
        setSyncResult(null);
        setError(null);
        setCleanMessage(null);

        try {
            const response = await actorSyncApi.syncActors(pagesToSync);
            if (response.success && response.data) {
                setSyncResult(response.data);
            } else {
                setError(response.error || 'Đồng bộ danh sách diễn viên thất bại');
            }
        } catch (err: any) {
            setError(err.message || 'Lỗi khi kích hoạt đồng bộ diễn viên');
        } finally {
            setSyncing(false);
        }
    };

    const handleCleanActors = async () => {
        if (syncing || cleaning) return;
        if (!confirm('Bạn có chắc chắn muốn xóa toàn bộ diễn viên và liên kết phim đã cào không?')) return;
        
        setCleaning(true);
        setSyncResult(null);
        setError(null);
        setCleanMessage(null);

        try {
            const response = await actorSyncApi.cleanActors();
            if (response.success) {
                setCleanMessage('Đã xoá toàn bộ dữ liệu diễn viên và liên kết phim.');
            } else {
                setError(response.error || 'Dọn dẹp dữ liệu thất bại');
            }
        } catch (err: any) {
            setError(err.message || 'Lỗi khi dọn dẹp dữ liệu');
        } finally {
            setCleaning(false);
        }
    };

    return (
        <div className="space-y-6 pb-12">
            <AdminPageHeader
                title="Đồng bộ diễn viên"
                description="Lấy danh sách diễn viên nổi tiếng từ TMDB, lấy phim của họ rồi liên kết với phim trong kho theo originalTitle."
                actions={
                    <Button variant="destructive" onClick={handleCleanActors} disabled={syncing || cleaning}>
                        <Trash2 />
                        Xoá dữ liệu đã đồng bộ
                    </Button>
                }
            />

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 lg:items-start">
                {/* Config & Action Card */}
                <Card>
                    <CardHeader>
                        <CardTitle>Cấu hình đồng bộ</CardTitle>
                        <CardDescription>Mỗi trang TMDB có 20 diễn viên. Càng nhiều trang càng chạy lâu.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Field>
                            <FieldLabel htmlFor="actor-pages">Số trang cần lấy</FieldLabel>
                            <Select
                                items={PAGE_ITEMS}
                                value={pagesToSync}
                                onValueChange={(value) => setPagesToSync(Number(value))}
                            >
                                <SelectTrigger id="actor-pages" className="w-full">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {PAGE_ITEMS.map((item) => (
                                        <SelectItem key={item.value} value={item.value}>
                                            {item.label}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <FieldDescription>Liên kết theo originalTitle với phim đã có trong kho.</FieldDescription>
                        </Field>
                    </CardContent>
                    <CardFooter className="justify-between gap-3 border-t">
                        {syncing ? (
                            <StatusLabel tone="running">Đang lấy diễn viên và liên kết phim</StatusLabel>
                        ) : (
                            <span className="text-sm text-ad-muted-foreground">Sẵn sàng</span>
                        )}
                        <Button onClick={handleSyncActors} disabled={syncing || cleaning}>
                            {syncing ? <Loader2 className="animate-spin" /> : <Play />}
                            {syncing ? 'Đang đồng bộ' : 'Bắt đầu đồng bộ'}
                        </Button>
                    </CardFooter>
                </Card>

                <div className="space-y-4">
                    {/* Error Message */}
                    {error && (
                        <AdminNotice tone="negative" title="Đồng bộ không thành công">
                            {error}
                        </AdminNotice>
                    )}

                    {/* Clean Message */}
                    {cleanMessage && (
                        <AdminNotice tone="positive" title="Đã xoá dữ liệu">
                            {cleanMessage}
                        </AdminNotice>
                    )}

                    {/* Sync Result Banner */}
                    <Card>
                        <CardHeader>
                            <CardTitle>Kết quả lần đồng bộ gần nhất</CardTitle>
                            {!syncResult && <CardDescription>Chưa chạy lần nào trong phiên này.</CardDescription>}
                        </CardHeader>
                        {syncResult && (
                            <CardContent>
                                <div className="grid grid-cols-2 gap-6">
                                    <AdminStat label="Diễn viên đã quét" value={syncResult.processedActors} />
                                    <AdminStat label="Phim trong kho đã liên kết" value={syncResult.linkedMovies} />
                                </div>
                            </CardContent>
                        )}
                    </Card>
                </div>
            </div>
        </div>
    );
}
