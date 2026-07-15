'use client';

import React, { useState, useEffect } from 'react';
import { Loader2, CheckCircle, XCircle, Clock, Search, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { apiClient } from '@/shared/lib/api/client';

type ReportStatus = 'PENDING' | 'RESOLVED' | 'REJECTED';

interface MovieReport {
    id: string;
    movieId: string;
    episodeId: string | null;
    userId: string;
    reason: string;
    details: string | null;
    status: ReportStatus;
    createdAt: string;
    user: { id: string; name: string; email: string };
    movie: { id: string; title: string };
}

export default function AdminReportsPage() {
    const [reports, setReports] = useState<MovieReport[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadReports();
    }, []);

    const loadReports = async () => {
        setLoading(true);
        try {
            const response = await apiClient.getAdminReports(0, 50) as any;
            if (response && response.reports) {
                setReports(response.reports);
            }
        } catch (error) {
            console.error('Failed to load reports', error);
            toast.error('Lỗi khi tải danh sách báo cáo');
        } finally {
            setLoading(false);
        }
    };

    const handleUpdateStatus = async (id: string, status: ReportStatus) => {
        try {
            await apiClient.updateReportStatus(id, status);
            toast.success('Đã cập nhật trạng thái');
            setReports(reports.map(r => r.id === id ? { ...r, status } : r));
        } catch (error) {
            toast.error('Lỗi khi cập nhật trạng thái');
        }
    };

    const getStatusBadge = (status: ReportStatus) => {
        switch (status) {
            case 'PENDING':
                return <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-yellow-500/10 text-yellow-500 border border-yellow-500/20"><Clock className="w-3.5 h-3.5" /> Chờ xử lý</span>;
            case 'RESOLVED':
                return <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-green-500/10 text-green-500 border border-green-500/20"><CheckCircle className="w-3.5 h-3.5" /> Đã xử lý</span>;
            case 'REJECTED':
                return <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-red-500/10 text-red-500 border border-red-500/20"><XCircle className="w-3.5 h-3.5" /> Đã từ chối</span>;
            default:
                return null;
        }
    };

    return (
        <div className="min-h-screen bg-[#09090b] text-white p-8">
            <div className="max-w-6xl mx-auto">
                <header className="mb-8">
                    <h1 className="text-3xl font-black uppercase tracking-tighter">Báo cáo lỗi</h1>
                    <p className="text-white/40 text-sm mt-1">Quản lý các báo cáo lỗi phim từ người dùng.</p>
                </header>

                <div className="bg-[#121214] border border-white/5 rounded-xl overflow-hidden shadow-2xl">
                    <div className="p-4 border-b border-white/5 bg-[#18181b] flex items-center justify-between">
                        <div className="relative w-64">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                            <input
                                type="text"
                                placeholder="Tìm kiếm báo cáo..."
                                className="w-full bg-[#09090b] border border-white/10 rounded-lg pl-9 pr-4 py-2 text-sm text-white focus:outline-none focus:border-[#e50914] transition-colors"
                            />
                        </div>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="border-b border-white/5 bg-[#18181b]/50">
                                    <th className="px-6 py-4 text-xs font-bold uppercase tracking-widest text-zinc-400">Phim</th>
                                    <th className="px-6 py-4 text-xs font-bold uppercase tracking-widest text-zinc-400">Người báo cáo</th>
                                    <th className="px-6 py-4 text-xs font-bold uppercase tracking-widest text-zinc-400">Lý do</th>
                                    <th className="px-6 py-4 text-xs font-bold uppercase tracking-widest text-zinc-400">Trạng thái</th>
                                    <th className="px-6 py-4 text-xs font-bold uppercase tracking-widest text-zinc-400">Hành động</th>
                                </tr>
                            </thead>
                            <tbody>
                                {loading ? (
                                    <tr>
                                        <td colSpan={5} className="px-6 py-20 text-center text-zinc-500">
                                            <div className="flex flex-col items-center justify-center gap-3">
                                                <Loader2 className="w-8 h-8 animate-spin text-[#e50914]" />
                                                <span className="text-sm font-medium uppercase tracking-widest">Đang tải dữ liệu...</span>
                                            </div>
                                        </td>
                                    </tr>
                                ) : reports.length === 0 ? (
                                    <tr>
                                        <td colSpan={5} className="px-6 py-20 text-center text-zinc-500">
                                            <p className="text-sm">Chưa có báo cáo nào.</p>
                                        </td>
                                    </tr>
                                ) : (
                                    reports.map((report) => (
                                        <tr key={report.id} className="border-b border-white/5 hover:bg-white/[0.02] transition-colors">
                                            <td className="px-6 py-4">
                                                <div className="font-bold text-sm text-white">{report.movie?.title || 'Phim không tồn tại'}</div>
                                                {report.episodeId && (
                                                    <div className="text-xs text-zinc-500 mt-1">Tập {report.episodeId}</div>
                                                )}
                                                <div className="text-[10px] text-zinc-600 mt-1">{new Date(report.createdAt).toLocaleString('vi-VN')}</div>
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="text-sm font-medium text-white">{report.user?.name || 'Vô danh'}</div>
                                                <div className="text-xs text-zinc-500">{report.user?.email || ''}</div>
                                            </td>
                                            <td className="px-6 py-4 max-w-xs">
                                                <span className="inline-block px-2.5 py-1 bg-white/5 border border-white/10 rounded-md text-xs font-medium text-white mb-2">
                                                    {report.reason}
                                                </span>
                                                {report.details && (
                                                    <p className="text-xs text-zinc-400 line-clamp-2 mt-1">{report.details}</p>
                                                )}
                                            </td>
                                            <td className="px-6 py-4">
                                                {getStatusBadge(report.status)}
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="flex items-center gap-2">
                                                    {report.status === 'PENDING' && (
                                                        <>
                                                            <button
                                                                onClick={() => handleUpdateStatus(report.id, 'RESOLVED')}
                                                                className="px-3 py-1.5 bg-green-500/10 hover:bg-green-500/20 text-green-500 rounded-md text-xs font-medium transition-colors border border-green-500/20"
                                                            >
                                                                Đã xử lý
                                                            </button>
                                                            <button
                                                                onClick={() => handleUpdateStatus(report.id, 'REJECTED')}
                                                                className="px-3 py-1.5 bg-red-500/10 hover:bg-red-500/20 text-red-500 rounded-md text-xs font-medium transition-colors border border-red-500/20"
                                                            >
                                                                Từ chối
                                                            </button>
                                                        </>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div>
    );
}
