'use client';

import React, { useEffect, useState, useTransition } from 'react';
import { cronLogsService, CronJobLog } from '@/features/admin/cron-logs/api/cron-logs.service';
import { 
    Play, 
    RefreshCw, 
    Activity, 
    CheckCircle2, 
    XCircle, 
    Clock, 
    Layers, 
    Bell, 
    AlertCircle, 
    ChevronDown, 
    ChevronUp 
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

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
            {/* Header Area */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-black tracking-tight text-white mb-2 flex items-center gap-3">
                        <Activity className="w-8 h-8 text-[#e50914] animate-pulse" />
                        Giám Sát Hệ Thống CronJob
                    </h1>
                    <p className="text-zinc-500 text-sm font-medium">
                        Theo dõi thời gian thực lịch trình đồng bộ phim mới và tự động gửi thông báo từ KKPhim.
                    </p>
                </div>
                
                <div className="flex items-center gap-3">
                    <button
                        onClick={() => fetchLogs()}
                        disabled={loading || syncing}
                        className="flex items-center gap-2 px-4 py-2.5 rounded-lg border border-white/10 bg-white/5 hover:bg-white/10 text-white text-sm font-semibold transition-all disabled:opacity-50"
                    >
                        <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                        Tải lại
                    </button>
                    
                    <button
                        onClick={handleForceSync}
                        disabled={syncing || loading}
                        className="flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#e50914] hover:bg-[#b8070f] text-white text-sm font-bold shadow-lg shadow-[#e50914]/20 transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 disabled:scale-100"
                    >
                        <Play className={`w-4.5 h-4.5 fill-current ${syncing ? 'animate-ping' : ''}`} />
                        {syncing ? 'Đang cào phim...' : 'Quét phim thủ công'}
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

            {/* Sync Result Banner */}
            <AnimatePresence>
                {syncResult && (
                    <motion.div 
                        initial={{ opacity: 0, y: -20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -20 }}
                        className="p-5 rounded-xl border border-green-500/20 bg-green-500/10 flex items-start gap-4"
                    >
                        <CheckCircle2 className="w-6 h-6 text-green-500 flex-shrink-0 mt-0.5" />
                        <div className="flex-1">
                            <h4 className="text-base font-bold text-green-400">Đồng bộ hoàn tất!</h4>
                            <p className="text-sm text-green-300/80 mt-1">
                                Tiến trình quét phim đã chạy thành công. Quét qua <span className="font-extrabold text-white">{syncResult.processed}</span> phim, phát hiện và gửi thông báo chuông tập mới cho <span className="font-extrabold text-white">{syncResult.alerts}</span> phim truyền hình!
                            </p>
                        </div>
                        <button 
                            onClick={() => setSyncResult(null)}
                            className="text-green-400/60 hover:text-green-400 text-xs font-bold px-2 py-1 rounded hover:bg-white/5"
                        >
                            Đóng
                        </button>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Statistical Cards Dashboard */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
                {/* 1. Lần chạy cuối */}
                <div className="p-5 rounded-2xl bg-[#121214] border border-white/5 flex flex-col justify-between h-32 relative overflow-hidden group">
                    <div className="absolute right-[-10px] top-[-10px] opacity-[0.03] group-hover:scale-110 transition-transform duration-500">
                        <Activity className="w-28 h-28 text-white" />
                    </div>
                    <div className="text-xs font-bold text-zinc-500 uppercase tracking-wider">Trạng thái gần nhất</div>
                    <div className="flex items-center gap-2 mt-2">
                        {latestLog?.status === 'SUCCESS' ? (
                            <span className="flex items-center gap-1.5 text-green-500 text-lg font-black">
                                <CheckCircle2 className="w-5 h-5" /> THÀNH CÔNG
                            </span>
                        ) : latestLog?.status === 'FAILED' ? (
                            <span className="flex items-center gap-1.5 text-red-500 text-lg font-black">
                                <XCircle className="w-5 h-5" /> THẤT BẠI
                            </span>
                        ) : latestLog?.status === 'RUNNING' ? (
                            <span className="flex items-center gap-1.5 text-blue-500 text-lg font-black animate-pulse">
                                <Clock className="w-5 h-5 animate-spin" /> ĐANG CHẠY...
                            </span>
                        ) : (
                            <span className="text-zinc-400 font-bold">CHƯA CÓ DỮ LIỆU</span>
                        )}
                    </div>
                    <div className="text-[11px] text-zinc-500 mt-2 font-medium">
                        {latestLog ? `Cập nhật lúc: ${formatDate(latestLog.startedAt)}` : 'Chưa có lượt chạy'}
                    </div>
                </div>

                {/* 2. Tổng số lượt chạy */}
                <div className="p-5 rounded-2xl bg-[#121214] border border-white/5 flex flex-col justify-between h-32 relative overflow-hidden group">
                    <div className="absolute right-[-10px] top-[-10px] opacity-[0.03] group-hover:scale-110 transition-transform duration-500">
                        <Clock className="w-28 h-28 text-white" />
                    </div>
                    <div className="text-xs font-bold text-zinc-500 uppercase tracking-wider">Lịch sử tiến trình</div>
                    <div className="text-3xl font-black text-white mt-1">
                        {totalExecutions} <span className="text-sm font-medium text-zinc-500">lần chạy</span>
                    </div>
                    <div className="flex items-center gap-2.5 text-[11px] font-semibold mt-2">
                        <span className="text-green-500">{successExecutions} OK</span>
                        <span className="text-zinc-700">|</span>
                        <span className="text-red-500">{failedExecutions} Lỗi</span>
                    </div>
                </div>

                {/* 3. Tổng số phim đã cào */}
                <div className="p-5 rounded-2xl bg-[#121214] border border-white/5 flex flex-col justify-between h-32 relative overflow-hidden group">
                    <div className="absolute right-[-10px] top-[-10px] opacity-[0.03] group-hover:scale-110 transition-transform duration-500">
                        <Layers className="w-28 h-28 text-white" />
                    </div>
                    <div className="text-xs font-bold text-zinc-500 uppercase tracking-wider">Đã quét qua</div>
                    <div className="text-3xl font-black text-white mt-1">
                        {totalProcessed.toLocaleString('vi-VN')} <span className="text-sm font-medium text-zinc-500">bộ phim</span>
                    </div>
                    <div className="text-[11px] text-zinc-500 mt-2 font-medium">
                        Lưu vết trong cơ sở dữ liệu
                    </div>
                </div>

                {/* 4. Tổng thông báo bắn ra */}
                <div className="p-5 rounded-2xl bg-[#121214] border border-white/5 flex flex-col justify-between h-32 relative overflow-hidden group">
                    <div className="absolute right-[-10px] top-[-10px] opacity-[0.03] group-hover:scale-110 transition-transform duration-500">
                        <Bell className="w-28 h-28 text-white" />
                    </div>
                    <div className="text-xs font-bold text-zinc-500 uppercase tracking-wider">Thông báo phát chuông</div>
                    <div className="text-3xl font-black text-[#e50914] mt-1">
                        {totalAlerts} <span className="text-sm font-medium text-zinc-500">thông báo</span>
                    </div>
                    <div className="text-[11px] text-zinc-500 mt-2 font-medium">
                        Gửi thành công tới user bật chuông
                    </div>
                </div>
            </div>

            {/* Logs List Area */}
            <div className="bg-[#121214] border border-white/5 rounded-2xl overflow-hidden">
                <div className="p-6 border-b border-white/5 flex items-center justify-between">
                    <div>
                        <h3 className="text-lg font-extrabold text-white">Lịch sử chạy chi tiết</h3>
                        <p className="text-zinc-500 text-xs mt-1">Hiển thị tối đa 50 lượt chạy gần đây nhất.</p>
                    </div>
                </div>

                {loading ? (
                    <div className="py-20 flex flex-col items-center justify-center gap-4">
                        <RefreshCw className="w-8 h-8 text-[#e50914] animate-spin" />
                        <span className="text-zinc-500 text-sm font-medium">Đang tải lịch sử...</span>
                    </div>
                ) : logs.length === 0 ? (
                    <div className="py-20 flex flex-col items-center justify-center gap-3">
                        <AlertCircle className="w-12 h-12 text-zinc-700" />
                        <span className="text-zinc-500 text-sm font-medium">Chưa có lượt chạy nào được ghi nhận.</span>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm border-collapse">
                            <thead>
                                <tr className="border-b border-white/5 bg-white/[0.01] text-xs font-bold text-zinc-400 uppercase tracking-wider">
                                    <th className="px-6 py-4">Thời gian bắt đầu</th>
                                    <th className="px-6 py-4">Tên Tiến Trình</th>
                                    <th className="px-6 py-4">Trạng thái</th>
                                    <th className="px-6 py-4">Thời gian chạy</th>
                                    <th className="px-6 py-4 text-center">Phim đã quét</th>
                                    <th className="px-6 py-4 text-center">Thông báo phát</th>
                                    <th className="px-6 py-4 w-20"></th>
                                </tr>
                            </thead>
                            <tbody>
                                {logs.map((log) => {
                                    const isExpanded = expandedLogId === log.id;
                                    
                                    return (
                                        <React.Fragment key={log.id}>
                                            <tr 
                                                className={`border-b border-white/5 transition-all hover:bg-white/[0.02] cursor-pointer ${
                                                    log.status === 'FAILED' ? 'bg-red-500/[0.01]' : ''
                                                }`}
                                                onClick={() => {
                                                    if (log.status === 'FAILED') {
                                                        setExpandedLogId(isExpanded ? null : log.id);
                                                    }
                                                }}
                                            >
                                                <td className="px-6 py-4 font-semibold text-white whitespace-nowrap">
                                                    {formatDate(log.startedAt)}
                                                </td>
                                                <td className="px-6 py-4 text-zinc-400 font-medium">
                                                    {log.jobName}
                                                </td>
                                                <td className="px-6 py-4">
                                                    {log.status === 'SUCCESS' ? (
                                                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-green-500/10 text-green-500">
                                                            <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse"></span>
                                                            SUCCESS
                                                        </span>
                                                    ) : log.status === 'FAILED' ? (
                                                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-red-500/10 text-red-500">
                                                            <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse"></span>
                                                            FAILED
                                                        </span>
                                                    ) : (
                                                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-blue-500/10 text-blue-500">
                                                            <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-spin"></span>
                                                            RUNNING
                                                        </span>
                                                    )}
                                                </td>
                                                <td className="px-6 py-4 text-zinc-400 font-mono">
                                                    {formatDuration(log.durationMs)}
                                                </td>
                                                <td className="px-6 py-4 text-center text-white font-extrabold">
                                                    {log.processedCount}
                                                </td>
                                                <td className="px-6 py-4 text-center text-[#e50914] font-extrabold">
                                                    {log.alertCount}
                                                </td>
                                                <td className="px-6 py-4 text-center">
                                                    {log.status === 'FAILED' && (
                                                        <button className="text-zinc-500 hover:text-white transition-colors">
                                                            {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                                                        </button>
                                                    )}
                                                </td>
                                            </tr>

                                            {/* Expandable Error View */}
                                            <AnimatePresence>
                                                {log.status === 'FAILED' && isExpanded && (
                                                    <tr>
                                                        <td colSpan={7} className="px-6 py-4 bg-red-500/[0.03] border-b border-white/5">
                                                            <motion.div 
                                                                initial={{ opacity: 0, height: 0 }}
                                                                animate={{ opacity: 1, height: 'auto' }}
                                                                exit={{ opacity: 0, height: 0 }}
                                                                className="overflow-hidden"
                                                            >
                                                                <div className="flex items-start gap-2.5 text-xs text-red-400/90 font-mono leading-relaxed bg-[#1b1011] p-4 rounded-xl border border-red-500/10">
                                                                    <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" />
                                                                    <div className="whitespace-pre-wrap break-all">
                                                                        <strong className="text-red-300 font-bold block mb-1">Stack Trace:</strong>
                                                                        {log.errorMessage || 'Lỗi không xác định chi tiết'}
                                                                    </div>
                                                                </div>
                                                            </motion.div>
                                                        </td>
                                                    </tr>
                                                )}
                                            </AnimatePresence>
                                        </React.Fragment>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
}
