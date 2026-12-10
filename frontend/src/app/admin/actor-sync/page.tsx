'use client';

import React, { useState } from 'react';
import { Play, Trash2, Loader2 } from 'lucide-react';
import {
    adminButton,
    adminField,
    AdminNotice,
    AdminPageHeader,
    AdminPanel,
    AdminStat,
    StatusDot,
} from '@/features/admin/components/admin-ui';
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
        <div className="space-y-8 pb-12">
            <AdminPageHeader
                title="Đồng bộ diễn viên"
                description="Lấy danh sách diễn viên nổi tiếng từ TMDB, lấy phim của họ rồi liên kết với phim trong kho theo originalTitle."
                actions={
                    <button
                        onClick={handleCleanActors}
                        disabled={syncing || cleaning}
                        className={adminButton.danger}
                    >
                        <Trash2 className="w-4 h-4" strokeWidth={1.5} />
                        Xoá dữ liệu đã đồng bộ
                    </button>
                }
            />

            {/* Config & Action Card */}
            <AdminPanel
                title="Cấu hình đồng bộ"
                description="Mỗi trang TMDB có 20 diễn viên. Càng nhiều trang càng chạy lâu."
            >
                <div className="flex flex-col sm:flex-row sm:items-end gap-4">
                    <div className="flex-1 max-w-sm">
                        <label className={adminField.label} htmlFor="actor-pages">Số trang cần lấy</label>
                        <select
                            id="actor-pages"
                            value={pagesToSync}
                            onChange={(e) => setPagesToSync(Number(e.target.value))}
                            className={adminField.select}
                        >
                            {[1, 2, 3, 4, 5].map((page) => (
                                <option key={page} value={page}>{page} trang ({page * 20} diễn viên)</option>
                            ))}
                        </select>
                    </div>

                    <button
                        onClick={handleSyncActors}
                        disabled={syncing || cleaning}
                        className={adminButton.primary}
                    >
                        {syncing
                            ? <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.5} />
                            : <Play className="w-4 h-4" strokeWidth={1.5} />}
                        {syncing ? 'Đang đồng bộ' : 'Bắt đầu đồng bộ'}
                    </button>
                </div>

                {syncing && (
                    <p className="mt-4 inline-flex items-center gap-2 text-sm text-admin-secondary">
                        <StatusDot tone="running" /> Đang lấy diễn viên và liên kết phim
                    </p>
                )}
            </AdminPanel>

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
            {syncResult && (
                <AdminPanel title="Kết quả lần đồng bộ gần nhất" className="admin-rise-in">
                    <div className="grid grid-cols-2 gap-6 max-w-md">
                        <AdminStat label="Diễn viên đã quét" value={syncResult.processedActors} />
                        <AdminStat label="Phim trong kho đã liên kết" value={syncResult.linkedMovies} />
                    </div>
                </AdminPanel>
            )}
        </div>
    );
}
