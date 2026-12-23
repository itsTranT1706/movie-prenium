'use client';

import React, { useState, useEffect } from 'react';
import { Check, EllipsisVertical, Loader2, Search, X } from 'lucide-react';
import { AdminEmpty, AdminPageHeader, StatusLabel } from '@/features/admin/components/admin-ui';
import { AdminDataTable, SortableHeader, type ColumnDef } from '@/features/admin/components/admin-data-table';
import { Avatar, AvatarFallback } from '@/features/admin/ui/avatar';
import { Badge } from '@/features/admin/ui/badge';
import { Button } from '@/features/admin/ui/button';
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/features/admin/ui/card';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/features/admin/ui/dropdown-menu';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/features/admin/ui/input-group';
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

    const columns: ColumnDef<MovieReport>[] = [
        {
            id: 'movie',
            accessorFn: (r) => r.movie?.title ?? '',
            header: ({ column }) => <SortableHeader column={column} title="Phim" />,
            cell: ({ row }) => {
                const report = row.original;
                return (
                    <div className="min-w-0">
                        <div className="font-medium text-ad-foreground">{report.movie?.title || 'Phim không tồn tại'}</div>
                        {report.episodeId && (
                            <div className="mt-1 text-xs text-ad-muted-foreground">Tập {report.episodeId}</div>
                        )}
                    </div>
                );
            },
        },
        {
            id: 'user',
            accessorFn: (r) => r.user?.name ?? '',
            header: 'Người báo cáo',
            cell: ({ row }) => {
                const report = row.original;
                const name = report.user?.name || 'Vô danh';
                return (
                    <div className="flex items-center gap-3">
                        <Avatar size="sm">
                            <AvatarFallback>{name[0]?.toUpperCase()}</AvatarFallback>
                        </Avatar>
                        <div className="min-w-0">
                            <div className="text-ad-foreground">{name}</div>
                            <div className="text-xs text-ad-muted-foreground">{report.user?.email || ''}</div>
                        </div>
                    </div>
                );
            },
        },
        {
            id: 'reason',
            accessorKey: 'reason',
            header: 'Lý do',
            cell: ({ row }) => (
                <div className="max-w-xs whitespace-normal">
                    <Badge variant="outline">{row.original.reason}</Badge>
                    {row.original.details && (
                        <p className="mt-2 line-clamp-2 text-xs text-ad-muted-foreground">{row.original.details}</p>
                    )}
                </div>
            ),
        },
        {
            id: 'createdAt',
            accessorKey: 'createdAt',
            header: ({ column }) => <SortableHeader column={column} title="Thời gian" />,
            cell: ({ row }) => (
                <span className="font-admin-mono text-xs tabular-nums text-ad-muted-foreground">
                    {new Date(row.original.createdAt).toLocaleString('vi-VN')}
                </span>
            ),
        },
        {
            id: 'status',
            accessorKey: 'status',
            header: 'Trạng thái',
            cell: ({ row }) => getStatusBadge(row.original.status),
        },
        {
            id: 'actions',
            header: () => <span className="sr-only">Xử lý</span>,
            cell: ({ row }) => {
                const report = row.original;
                if (report.status !== 'PENDING') return null;
                return (
                    <div className="flex justify-end">
                        <DropdownMenu>
                            <DropdownMenuTrigger
                                render={<Button variant="ghost" size="icon-sm" aria-label="Xử lý báo cáo" />}
                            >
                                <EllipsisVertical />
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-44">
                                <DropdownMenuItem onClick={() => handleUpdateStatus(report.id, 'RESOLVED')}>
                                    <Check />
                                    Đã xử lý
                                </DropdownMenuItem>
                                <DropdownMenuItem variant="destructive" onClick={() => handleUpdateStatus(report.id, 'REJECTED')}>
                                    <X />
                                    Từ chối
                                </DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>
                    </div>
                );
            },
        },
    ];

    return (
        <div className="space-y-6">
            <AdminPageHeader title="Báo cáo lỗi" description="Lỗi phim do người dùng gửi lên." />

            <Card className="gap-0 py-0">
                <CardHeader className="border-b py-4">
                    <CardTitle>Danh sách báo cáo</CardTitle>
                    <CardDescription>
                        <span className="font-admin-mono tabular-nums">{reports.length}</span> báo cáo gần nhất
                    </CardDescription>
                    <CardAction>
                        <InputGroup className="w-56 sm:w-72">
                            <InputGroupAddon>
                                <Search />
                            </InputGroupAddon>
                            <InputGroupInput type="text" placeholder="Tìm báo cáo" aria-label="Tìm báo cáo" />
                        </InputGroup>
                    </CardAction>
                </CardHeader>
                <CardContent className="px-0">
                    {loading ? (
                        <div className="flex items-center justify-center gap-2 py-16 text-sm text-ad-muted-foreground">
                            <Loader2 className="size-4 animate-spin" />
                            Đang tải
                        </div>
                    ) : reports.length === 0 ? (
                        <div className="p-6">
                            <AdminEmpty title="Chưa có báo cáo nào" />
                        </div>
                    ) : (
                        <AdminDataTable data={reports} columns={columns} getRowId={(r) => r.id} unit="báo cáo" />
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
