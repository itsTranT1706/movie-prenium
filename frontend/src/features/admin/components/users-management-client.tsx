'use client';

import React, { useState, useEffect } from 'react';
import { Search, Loader2, RefreshCw, Users, Crown, UserRound, ShieldCheck } from 'lucide-react';
import { apiClient } from '@/shared/lib/api';
import { toast } from 'sonner';
import { cn } from '@/shared/lib/utils';
import { User, UserTier } from '@/types';
import { AdminEmpty, AdminPageHeader, StatusLabel } from './admin-ui';
import { AdminDataTable, SortableHeader, type ColumnDef } from './admin-data-table';
import { Avatar, AvatarFallback, AvatarImage } from '@/features/admin/ui/avatar';
import { Badge } from '@/features/admin/ui/badge';
import { Button } from '@/features/admin/ui/button';
import { Card, CardContent, CardHeader } from '@/features/admin/ui/card';
import { Input } from '@/features/admin/ui/input';
import { ToggleGroup, ToggleGroupItem } from '@/features/admin/ui/toggle-group';

/** Single-choice filter on AdminCN ToggleGroup. */
function FilterToggle<T extends string>({
    options,
    value,
    onChange,
    label,
}: {
    options: { id: T; label: string }[];
    value: T;
    onChange: (id: T) => void;
    label: string;
}) {
    return (
        <ToggleGroup
            aria-label={label}
            variant="outline"
            spacing={0}
            value={[value]}
            onValueChange={(next) => {
                const picked = next[next.length - 1] as T | undefined;
                if (picked) onChange(picked);
            }}
        >
            {options.map((o) => (
                <ToggleGroupItem key={o.id} value={o.id} className="px-3 aria-pressed:text-ad-foreground text-ad-muted-foreground">
                    {o.label}
                </ToggleGroupItem>
            ))}
        </ToggleGroup>
    );
}

function UserAvatar({ user }: { user: User }) {
    return (
        <Avatar>
            {user.avatar && <AvatarImage src={user.avatar} alt={user.name || user.email} />}
            <AvatarFallback className="text-xs uppercase">{(user.name || user.email).substring(0, 2)}</AvatarFallback>
        </Avatar>
    );
}

function StatCard({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
    return (
        <Card>
            <CardHeader className="flex items-center gap-2">
                <div className="flex size-8 shrink-0 items-center justify-center rounded-sm bg-ad-primary/10 text-ad-primary">{icon}</div>
                <span className="font-admin-mono text-2xl font-semibold tabular-nums">{value}</span>
            </CardHeader>
            <CardContent>
                <span className="text-sm text-ad-muted-foreground">{label}</span>
            </CardContent>
        </Card>
    );
}

export function UsersManagementClient() {
    const [users, setUsers] = useState<User[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isError, setIsError] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedTier, setSelectedTier] = useState<'ALL' | 'FREE' | 'PRO'>('ALL');
    const [selectedRole, setSelectedRole] = useState<'ALL' | 'USER' | 'ADMIN'>('ALL');
    const [updatingUserId, setUpdatingUserId] = useState<string | null>(null);

    const fetchUsers = async () => {
        try {
            setIsLoading(true);
            setIsError(false);
            const response = await apiClient.getAllUsersForAdmin();
            if (response.success && response.data) {
                setUsers(response.data);
            } else {
                setIsError(true);
                toast.error('Không thể tải danh sách người dùng: ' + (response.error || 'Lỗi không xác định'));
            }
        } catch (error) {
            console.error('Failed to fetch users:', error);
            setIsError(true);
            toast.error('Lỗi kết nối khi tải danh sách người dùng');
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchUsers();
    }, []);

    const handleUpdateTier = async (userId: string, currentTier?: 'FREE' | 'PRO') => {
        const newTier = currentTier === 'PRO' ? 'FREE' : 'PRO';
        const actionText = newTier === 'PRO' ? 'nâng cấp lên PRO' : 'hạ cấp xuống FREE';

        try {
            setUpdatingUserId(userId);
            const response = await apiClient.updateUserTierForAdmin(userId, newTier);
            
            if (response.success) {
                toast.success(`Đã ${actionText} cho người dùng`);
                // Update local state
                setUsers(prev => prev.map(u => 
                    u.id === userId ? { ...u, tier: newTier } : u
                ));
            } else {
                toast.error(`Thất bại khi cập nhật: ${response.error || 'Lỗi hệ thống'}`);
            }
        } catch (error) {
            console.error('Error updating tier:', error);
            toast.error('Lỗi kết nối khi cập nhật gói người dùng');
        } finally {
            setUpdatingUserId(null);
        }
    };

    // Filters
    const filteredUsers = users.filter(user => {
        const matchesSearch = 
            user.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
            user.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
            !!user.watermarkCode?.toLowerCase().includes(searchTerm.trim().toLowerCase());
        
        const matchesTier = 
            selectedTier === 'ALL' || 
            (selectedTier === 'FREE' && (!user.tier || user.tier === 'FREE')) ||
            (selectedTier === 'PRO' && user.tier === 'PRO');

        const matchesRole = 
            selectedRole === 'ALL' || 
            user.role === selectedRole;

        return matchesSearch && matchesTier && matchesRole;
    });

    // Stats
    const totalUsers = users.length;
    const proUsers = users.filter(u => u.tier === 'PRO').length;
    const freeUsers = users.filter(u => !u.tier || u.tier === 'FREE').length;
    const adminUsers = users.filter(u => u.role === 'ADMIN').length;

    const columns: ColumnDef<User>[] = [
        {
            id: 'member',
            accessorFn: (u) => u.name || '',
            header: ({ column }) => <SortableHeader column={column} title="Thành viên" />,
            cell: ({ row }) => (
                <div className="flex items-center gap-3">
                    <UserAvatar user={row.original} />
                    <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-ad-foreground">{row.original.name || 'Chưa đặt tên'}</p>
                        <p className="max-w-[220px] truncate font-admin-mono text-xs text-ad-muted-foreground">{row.original.id}</p>
                    </div>
                </div>
            ),
        },
        {
            accessorKey: 'email',
            header: ({ column }) => <SortableHeader column={column} title="Email" />,
            cell: ({ row }) => <span className="text-ad-muted-foreground">{row.original.email}</span>,
        },
        {
            accessorKey: 'watermarkCode',
            header: 'Mã trên video',
            cell: ({ row }) => <span className="font-admin-mono text-xs text-ad-muted-foreground">{row.original.watermarkCode || '—'}</span>,
        },
        {
            accessorKey: 'role',
            header: 'Vai trò',
            cell: ({ row }) =>
                row.original.role === 'ADMIN' ? <Badge>Quản trị</Badge> : <Badge variant="outline">Người dùng</Badge>,
        },
        {
            id: 'tier',
            accessorFn: (u) => u.tier || 'FREE',
            header: ({ column }) => <SortableHeader column={column} title="Gói" />,
            cell: ({ row }) =>
                row.original.tier === 'PRO' ? (
                    <StatusLabel tone="positive">PRO</StatusLabel>
                ) : (
                    <StatusLabel tone="neutral">Miễn phí</StatusLabel>
                ),
        },
        {
            id: 'actions',
            header: () => <span className="block text-right">Thao tác</span>,
            cell: ({ row }) => {
                const user = row.original;
                const isPro = user.tier === 'PRO';
                if (user.role === 'ADMIN') {
                    return <span className="block text-right text-xs text-ad-muted-foreground">Không đổi gói quản trị</span>;
                }
                const isUpdating = updatingUserId === user.id;
                return (
                    <div className="flex justify-end">
                        <Button
                            variant={isPro ? 'outline' : 'default'}
                            size="sm"
                            disabled={isUpdating}
                            onClick={() => handleUpdateTier(user.id, user.tier as UserTier | undefined)}
                        >
                            {isUpdating && <Loader2 className="animate-spin" />}
                            {isPro ? 'Hạ xuống miễn phí' : 'Nâng lên PRO'}
                        </Button>
                    </div>
                );
            },
        },
    ];

    const statValue = (n: number) => (isLoading && users.length === 0 ? '—' : n.toLocaleString('vi-VN'));

    return (
        <div className="space-y-6">
            <AdminPageHeader
                title="Người dùng"
                description="Xem thành viên, đổi gói PRO và kiểm tra quyền tài khoản."
                actions={
                    <Button variant="outline" onClick={fetchUsers} disabled={isLoading}>
                        <RefreshCw className={cn(isLoading && 'animate-spin')} />
                        Làm mới
                    </Button>
                }
            />

            <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard icon={<Users className="size-4" />} label="Tổng thành viên" value={statValue(totalUsers)} />
                <StatCard icon={<Crown className="size-4" />} label="Gói PRO" value={statValue(proUsers)} />
                <StatCard icon={<UserRound className="size-4" />} label="Gói miễn phí" value={statValue(freeUsers)} />
                <StatCard icon={<ShieldCheck className="size-4" />} label="Quản trị viên" value={statValue(adminUsers)} />
            </div>

            <Card className="py-0">
                <div className="flex flex-col gap-3 border-b px-6 py-4 lg:flex-row lg:items-center lg:justify-between">
                    <label className="relative w-full max-w-sm">
                        <span className="sr-only">Tìm thành viên</span>
                        <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-ad-muted-foreground" />
                        <Input
                            type="text"
                            placeholder="Tìm theo tên, email, ID hoặc mã trên video"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="pl-8"
                        />
                    </label>

                    <div className="flex flex-wrap items-center gap-2">
                        <FilterToggle
                            label="Lọc theo gói"
                            value={selectedTier}
                            onChange={setSelectedTier}
                            options={[
                                { id: 'ALL', label: 'Mọi gói' },
                                { id: 'FREE', label: 'Miễn phí' },
                                { id: 'PRO', label: 'PRO' },
                            ]}
                        />
                        <FilterToggle
                            label="Lọc theo vai trò"
                            value={selectedRole}
                            onChange={setSelectedRole}
                            options={[
                                { id: 'ALL', label: 'Mọi vai trò' },
                                { id: 'USER', label: 'Người dùng' },
                                { id: 'ADMIN', label: 'Quản trị' },
                            ]}
                        />
                    </div>
                </div>

                {isLoading && users.length === 0 ? (
                    <div className="flex items-center justify-center gap-3 py-20 text-sm text-ad-muted-foreground">
                        <Loader2 className="size-4 animate-spin" />
                        Đang tải danh sách thành viên
                    </div>
                ) : isError ? (
                    <div className="p-6">
                        <AdminEmpty
                            title="Không tải được danh sách thành viên"
                            description="Kiểm tra kết nối tới server rồi thử lại."
                            action={
                                <Button variant="outline" onClick={fetchUsers}>
                                    Thử lại
                                </Button>
                            }
                        />
                    </div>
                ) : (
                    <AdminDataTable
                        data={filteredUsers}
                        columns={columns}
                        getRowId={(u) => u.id}
                        unit="thành viên"
                        emptyText="Không có thành viên khớp bộ lọc. Đổi từ khoá hoặc bỏ bớt bộ lọc."
                    />
                )}
            </Card>
        </div>
    );
}
