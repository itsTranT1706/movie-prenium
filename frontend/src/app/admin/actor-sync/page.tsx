'use client';

import React, { useState } from 'react';
import { 
    Play, 
    AlertCircle, 
    Users,
    Trash2,
    CheckCircle2 
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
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
                setCleanMessage('Đã dọn dẹp sạch toàn bộ dữ liệu diễn viên và liên kết phim!');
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
            {/* Header Area */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-black tracking-tight text-white mb-2 flex items-center gap-3">
                        <Users className="w-8 h-8 text-[#e50914] animate-pulse" />
                        Đồng Bộ Diễn Viên (TMDB Popular)
                    </h1>
                    <p className="text-zinc-500 text-sm font-medium">
                        Cào danh sách diễn viên nổi tiếng từ TMDB, lấy phim của họ và liên kết với phim local theo originalTitle.
                    </p>
                </div>

                <div>
                    <button
                        onClick={handleCleanActors}
                        disabled={syncing || cleaning}
                        className="flex items-center gap-2 px-4 py-2.5 rounded-lg border border-red-500/20 bg-red-500/5 hover:bg-red-500/10 text-red-400 text-sm font-semibold transition-all disabled:opacity-50"
                    >
                        <Trash2 className="w-4 h-4" />
                        Xóa dữ liệu cào thử nghiệm
                    </button>
                </div>
            </div>

            {/* Config & Action Card */}
            <div className="bg-[#121214] border border-white/5 rounded-3xl p-8 space-y-6">
                <h3 className="text-lg font-bold text-white">Cấu hình đồng bộ thử nghiệm</h3>
                
                <div className="flex flex-col sm:flex-row sm:items-end gap-6">
                    <div className="flex-1 space-y-2">
                        <label className="text-xs font-bold uppercase tracking-widest text-zinc-400">Số lượng trang cần cào (20 diễn viên/trang)</label>
                        <select 
                            value={pagesToSync}
                            onChange={(e) => setPagesToSync(Number(e.target.value))}
                            className="w-full bg-[#1c1c1f] border border-white/5 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-[#e50914]/50 transition-colors"
                        >
                            {[1, 2, 3, 4, 5].map((page) => (
                                <option key={page} value={page}>Cào {page} trang ({page * 20} diễn viên)</option>
                            ))}
                        </select>
                    </div>

                    <button
                        onClick={handleSyncActors}
                        disabled={syncing || cleaning}
                        className="flex items-center justify-center gap-2 px-8 py-3.5 rounded-xl bg-[#e50914] hover:bg-[#b8070f] text-white text-sm font-bold shadow-lg shadow-[#e50914]/20 transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 disabled:scale-100 min-w-[200px]"
                    >
                        <Play className={`w-4 h-4 fill-current ${syncing ? 'animate-ping' : ''}`} />
                        {syncing ? 'Đang cào & map phim...' : 'Bắt đầu đồng bộ'}
                    </button>
                </div>
            </div>

            {/* Error Message */}
            {error && (
                <div className="p-4 rounded-xl border border-red-500/20 bg-red-500/10 flex items-start gap-3">
                    <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
                    <div>
                        <h4 className="text-sm font-bold text-red-400">Đã xảy ra lỗi</h4>
                        <p className="text-xs text-red-300/80 mt-1">{error}</p>
                    </div>
                </div>
            )}

            {/* Clean Message */}
            {cleanMessage && (
                <div className="p-4 rounded-xl border border-green-500/20 bg-green-500/10 flex items-start gap-3">
                    <CheckCircle2 className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5" />
                    <div>
                        <h4 className="text-sm font-bold text-green-400">Đã dọn dẹp</h4>
                        <p className="text-xs text-green-300/80 mt-1">{cleanMessage}</p>
                    </div>
                </div>
            )}

            {/* Sync Result Banner */}
            <AnimatePresence>
                {syncResult && (
                    <motion.div
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        className="p-6 rounded-2xl border border-green-500/20 bg-green-500/10 flex items-start gap-4"
                    >
                        <CheckCircle2 className="w-6 h-6 text-green-500 flex-shrink-0 mt-0.5" />
                        <div className="space-y-1">
                            <h4 className="text-base font-bold text-green-400">Đồng bộ hoàn tất thành công!</h4>
                            <p className="text-sm text-green-300/80">
                                Hệ thống đã quét qua danh sách diễn viên nổi bật và liên kết dữ liệu phim.
                            </p>
                            <div className="flex gap-8 mt-4">
                                <div>
                                    <span className="block text-[10px] text-zinc-500 font-bold uppercase tracking-wider">Số diễn viên đã quét</span>
                                    <span className="text-2xl font-black text-white font-mono">{syncResult.processedActors}</span>
                                </div>
                                <div>
                                    <span className="block text-[10px] text-zinc-500 font-bold uppercase tracking-wider">Số phim local đã map thành công</span>
                                    <span className="text-2xl font-black text-white font-mono">{syncResult.linkedMovies}</span>
                                </div>
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
