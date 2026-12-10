'use client';

import React, { useState, useEffect } from 'react';
import { Loader2, Search } from 'lucide-react';
import { cn } from '@/shared/lib/utils';
import {
    AdminEmpty,
    AdminPageHeader,
    StatusLabel,
    adminButton,
    adminField,
    adminSurface,
} from '@/features/admin/components/admin-ui';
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
                return <StatusLabel tone="running">Chờ xử lý</StatusLabel>;
            case 'RESOLVED':
                return <StatusLabel tone="positive">Đã xử lý</StatusLabel>;
            case 'REJECTED':
                return <StatusLabel tone="neutral">Đã từ chối</StatusLabel>;
            default:
                return null;
        }
    };

    return (
        <div className="space-y-8">
            <AdminPageHeader title="Báo cáo lỗi" description="Lỗi phim do người dùng gửi lên." />

            <section className={cn(adminSurface.panel, 'overflow-hidden')}>
                <div className="p-4 border-b border-admin-line">
                    <label className="relative block w-full sm:w-72">
                        <span className="sr-only">Tìm báo cáo</span>
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-admin-muted pointer-events-none" strokeWidth={1.5} />
                        <input
                            type="text"
                            placeholder="Tìm báo cáo"
                            className={cn(adminField.input, 'pl-9')}
                        />
                    </label>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full border-collapse">
                        <thead>
                            <tr>
                                <th className={adminSurface.tableHead}>Phim</th>
                                <th className={adminSurface.tableHead}>Người báo cáo</th>
                                <th className={adminSurface.tableHead}>Lý do</th>
                                <th className={adminSurface.tableHead}>Trạng thái</th>
                                <th className={cn(adminSurface.tableHead, 'text-right')}>Xử lý</th>
                            </tr>
                        </thead>
                        <tbody>
                            {loading ? (
                                <tr>
                                    <td colSpan={5} className="px-4 py-16 text-center">
                                        <span className="inline-flex items-center gap-2 text-sm text-admin-muted">
                                            <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.5} />
                                            Đang tải
                                        </span>
                                    </td>
                                </tr>
                            ) : reports.length === 0 ? (
                                <tr>
                                    <td colSpan={5} className="p-6">
                                        <AdminEmpty title="Chưa có báo cáo nào" />
                                    </td>
                                </tr>
                            ) : (
                                reports.map((report) => (
                                    <tr key={report.id} className={cn(adminSurface.row, 'align-top')}>
                                        <td className={adminSurface.tableCell}>
                                            <div className="text-admin-text">{report.movie?.title || 'Phim không tồn tại'}</div>
                                            {report.episodeId && (
                                                <div className="mt-1 text-xs text-admin-muted">Tập {report.episodeId}</div>
                                            )}
                                            <div className={cn(adminSurface.mono, 'mt-1 text-xs text-admin-muted')}>
                                                {new Date(report.createdAt).toLocaleString('vi-VN')}
                                            </div>
                                        </td>
                                        <td className={adminSurface.tableCell}>
                                            <div className="text-admin-text">{report.user?.name || 'Vô danh'}</div>
                                            <div className="mt-0.5 text-xs text-admin-muted">{report.user?.email || ''}</div>
                                        </td>
                                        <td className={cn(adminSurface.tableCell, 'max-w-xs')}>
                                            <span className="inline-block px-2 py-0.5 rounded-md bg-admin-raised border border-admin-line text-xs text-admin-text">
                                                {report.reason}
                                            </span>
                                            {report.details && (
                                                <p className="mt-2 text-xs text-admin-secondary line-clamp-2">{report.details}</p>
                                            )}
                                        </td>
                                        <td className={adminSurface.tableCell}>
                                            {getStatusBadge(report.status)}
                                        </td>
                                        <td className={adminSurface.tableCell}>
                                            <div className="flex items-center justify-end gap-2">
                                                {report.status === 'PENDING' && (
                                                    <>
                                                        <button
                                                            onClick={() => handleUpdateStatus(report.id, 'RESOLVED')}
                                                            className={cn(adminButton.secondary, adminButton.sm)}
                                                        >
                                                            Đã xử lý
                                                        </button>
                                                        <button
                                                            onClick={() => handleUpdateStatus(report.id, 'REJECTED')}
                                                            className={cn(adminButton.ghost, adminButton.sm)}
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
            </section>
        </div>
    );
}
