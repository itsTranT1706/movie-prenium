'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Play, Trash2, Loader2 } from 'lucide-react';
import {
    AdminModal,
    AdminNotice,
    AdminPageHeader,
    AdminStat,
    StatusLabel,
} from '@/features/admin/components/admin-ui';
import { actorSyncService, DELETE_ACTORS_PHRASE, type ActorSyncStatus } from '@/features/admin/actors/api/actor-sync.service';
import { Button } from '@/features/admin/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/features/admin/ui/card';
import { Field, FieldDescription, FieldLabel } from '@/features/admin/ui/field';
import { Input } from '@/features/admin/ui/input';
import { Progress } from '@/features/admin/ui/progress';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/features/admin/ui/select';

const POLL_MS = 4000;
const STATUS = {
    RUNNING: { tone: 'running', label: 'Đang chạy' },
    SUCCESS: { tone: 'positive', label: 'Hoàn tất' },
    FAILED: { tone: 'negative', label: 'Lỗi' },
} as const;
const PAGE_ITEMS = [1, 2, 3, 4, 5].map((page) => ({ value: page, label: `${page} trang (${page * 20} diễn viên)` }));

export default function AdminActorSyncPage() {
    const [pagesToSync, setPagesToSync] = useState(1);
    const [status, setStatus] = useState<ActorSyncStatus | null>(null);
    const [loading, setLoading] = useState(true);
    const [starting, setStarting] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [confirmOpen, setConfirmOpen] = useState(false);
    const [phrase, setPhrase] = useState('');
    const [cleaning, setCleaning] = useState(false);
    const [cleanMessage, setCleanMessage] = useState<string | null>(null);

    const running = status?.status === 'RUNNING';

    const loadStatus = useCallback(
        () =>
            actorSyncService.getStatus().then((res) => {
                if (res.success) {
                    setStatus(res.data ?? null);
                    setError(null);
                } else {
                    setError(res.error || 'Không đọc được trạng thái đồng bộ');
                }
                setLoading(false);
            }),
        []
    );

    useEffect(() => {
        loadStatus();
    }, [loadStatus]);

    // The job runs on the server, so leaving and reopening this page keeps showing its progress.
    useEffect(() => {
        if (!running) return;
        const timer = setInterval(loadStatus, POLL_MS);
        return () => clearInterval(timer);
    }, [running, loadStatus]);

    const handleSyncActors = async () => {
        setStarting(true);
        setError(null);
        setCleanMessage(null);
        const res = await actorSyncService.start(pagesToSync);
        if (res.success && res.data) setStatus(res.data);
        else setError(res.error || 'Không bắt đầu được lượt đồng bộ');
        setStarting(false);
    };

    const closeConfirm = () => {
        setConfirmOpen(false);
        setPhrase('');
    };

    const handleCleanActors = async () => {
        setCleaning(true);
        setError(null);
        const res = await actorSyncService.deleteAll(phrase);
        setCleaning(false);
        closeConfirm();
        if (res.success && res.data) setCleanMessage(`Đã xoá ${res.data.deleted.toLocaleString('vi-VN')} diễn viên và các liên kết phim.`);
        else setError(res.error || 'Không xoá được dữ liệu');
    };

    return (
        <div className="space-y-6 pb-12">
            <AdminPageHeader
                title="Đồng bộ diễn viên"
                description="Lấy danh sách diễn viên nổi tiếng từ TMDB, lấy phim của họ rồi liên kết với phim trong kho theo originalTitle."
                actions={
                    <Button variant="destructive" onClick={() => setConfirmOpen(true)} disabled={loading || starting || running || cleaning}>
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
                        <CardDescription>Mỗi trang TMDB có 20 diễn viên. Mỗi trang mất hơn 1 phút, chạy nền trên server.</CardDescription>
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
                        {running ? (
                            <StatusLabel tone="running">Đang lấy diễn viên và liên kết phim</StatusLabel>
                        ) : (
                            <span className="text-sm text-ad-muted-foreground">Sẵn sàng</span>
                        )}
                        <Button onClick={handleSyncActors} disabled={loading || starting || running || cleaning}>
                            {running || starting ? <Loader2 className="animate-spin" /> : <Play />}
                            {running || starting ? 'Đang đồng bộ' : 'Bắt đầu đồng bộ'}
                        </Button>
                    </CardFooter>
                </Card>

                <div className="space-y-4">
                    {/* Error Message */}
                    {error && (
                        <AdminNotice tone="negative" title="Đã xảy ra lỗi">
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
                            <CardDescription>
                                {status ? new Date(status.startedAt).toLocaleString('vi-VN') : loading ? 'Đang tải' : 'Chưa có lượt chạy nào trong 7 ngày qua.'}
                            </CardDescription>
                        </CardHeader>
                        {status && (
                            <CardContent className="space-y-6">
                                <StatusLabel tone={STATUS[status.status].tone}>{STATUS[status.status].label}</StatusLabel>
                                {running && <Progress value={Math.min(100, (status.processedActors / status.totalActors) * 100)} />}
                                <div className="grid grid-cols-2 gap-6">
                                    <AdminStat label="Diễn viên đã quét" value={running ? `${status.processedActors}/${status.totalActors}` : status.processedActors} />
                                    <AdminStat label="Phim trong kho đã liên kết" value={status.linkedMovies} />
                                </div>
                                {status.error && <p className="text-sm break-words text-ad-destructive">{status.error}</p>}
                            </CardContent>
                        )}
                    </Card>
                </div>
            </div>

            <AdminModal
                open={confirmOpen}
                onClose={closeConfirm}
                title="Xoá toàn bộ diễn viên"
                description="Xoá mọi diễn viên và liên kết với phim. Phim không bị xoá. Không hoàn tác được."
                size="sm"
                footer={
                    <>
                        <Button variant="outline" onClick={closeConfirm} disabled={cleaning}>
                            Huỷ
                        </Button>
                        <Button variant="destructive" onClick={handleCleanActors} disabled={phrase !== DELETE_ACTORS_PHRASE || cleaning}>
                            {cleaning ? <Loader2 className="animate-spin" /> : <Trash2 />}
                            Xoá
                        </Button>
                    </>
                }
            >
                <Field>
                    <FieldLabel htmlFor="confirm-phrase">Gõ {DELETE_ACTORS_PHRASE} để xác nhận</FieldLabel>
                    <Input id="confirm-phrase" autoComplete="off" value={phrase} onChange={(e) => setPhrase(e.target.value)} />
                </Field>
            </AdminModal>
        </div>
    );
}
