'use client';

import React, { useState, useEffect } from 'react';
import { Search, Loader2, RefreshCw } from 'lucide-react';
import { apiClient } from '@/shared/lib/api';
import { toast } from 'sonner';
import { cn } from '@/shared/lib/utils';
import { User, UserTier } from '@/types';
import {
    AdminEmpty,
    AdminPageHeader,
    AdminStat,
    StatusDot,
    adminButton,
    adminField,
    adminSurface,
} from './admin-ui';

/** Segmented filter control (one selected option, raised surface). */
function Segmented<T extends string>({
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
        <div role="group" aria-label={label} className="flex items-center gap-0.5 p-0.5 bg-admin-card border border-admin-line rounded-lg">
            {options.map((o) => (
                <button
                    key={o.id}
                    onClick={() => onChange(o.id)}
                    aria-pressed={value === o.id}
                    className={cn(
                        'h-8 px-3 text-sm rounded-md transition-colors duration-150 ease-admin',
                        value === o.id
                            ? 'bg-admin-raised text-admin-text shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]'
                            : 'text-admin-muted hover:text-admin-secondary'
                    )}
                >
                    {o.label}
                </button>
            ))}
        </div>
    );
}

function UserAvatar({ user }: { user: User }) {
    return (
        <div className="w-8 h-8 rounded-full bg-admin-raised border border-admin-line flex items-center justify-center overflow-hidden shrink-0">
            {user.avatar ? (
                <img
                    src={user.avatar}
                    alt={user.name || user.email}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                        (e.target as HTMLImageElement).src = `https://api.dicebear.com/7.x/initials/svg?seed=${user.name || user.email}&backgroundColor=e50914&textColor=white`;
                    }}
                />
            ) : (
                <span className="text-xs text-admin-secondary uppercase">
                    {(user.name || user.email).substring(0, 2)}
                </span>
            )}
        </div>
    );
}

function TierLabel({ isPro }: { isPro: boolean }) {
    return (
        <span className="inline-flex items-center gap-2 text-sm text-admin-secondary">
            <StatusDot tone={isPro ? 'positive' : 'neutral'} />
            {isPro ? 'PRO' : 'Miễn phí'}
        </span>
    );
}

function TierButton({
    isPro,
    isUpdating,
    onClick,
    className,
}: {
    isPro: boolean;
    isUpdating: boolean;
    onClick: () => void;
    className?: string;
}) {
    return (
        <button
            onClick={onClick}
            disabled={isUpdating}
            className={cn(adminButton.secondary, adminButton.sm, isPro && 'text-admin-secondary', className)}
        >
            {isUpdating && <Loader2 className="w-4 h-4 animate-spin text-admin-muted" strokeWidth={1.5} />}
            <span>{isPro ? 'Hạ xuống miễn phí' : 'Nâng lên PRO'}</span>
        </button>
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
            user.id.toLowerCase().includes(searchTerm.toLowerCase());
        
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


    return (
        <div className="space-y-8">
            <AdminPageHeader
                title="Người dùng"
                description="Xem thành viên, đổi gói PRO và kiểm tra quyền tài khoản."
                actions={
                    <button onClick={fetchUsers} disabled={isLoading} className={adminButton.secondary}>
                        <RefreshCw className={cn('w-4 h-4 text-admin-muted', isLoading && 'animate-spin')} strokeWidth={1.5} />
                        <span>Làm mới</span>
                    </button>
                }
            />

            <section className={cn(adminSurface.panel, 'grid grid-cols-2 lg:grid-cols-4 divide-admin-line lg:divide-x')}>
                {[
                    { name: 'Tổng thành viên', value: totalUsers },
                    { name: 'Gói PRO', value: proUsers },
                    { name: 'Gói miễn phí', value: freeUsers },
                    { name: 'Quản trị viên', value: adminUsers },
                ].map((stat) => (
                    <div key={stat.name} className="px-6 py-5">
                        <AdminStat label={stat.name} value={isLoading && users.length === 0 ? '—' : stat.value.toLocaleString('vi-VN')} />
                    </div>
                ))}
            </section>

            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                <label className="relative flex-1 max-w-md">
                    <span className="sr-only">Tìm thành viên</span>
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-admin-muted pointer-events-none" strokeWidth={1.5} />
                    <input
                        type="text"
                        placeholder="Tìm theo tên, email hoặc ID"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className={cn(adminField.input, 'pl-9')}
                    />
                </label>

                <div className="flex flex-wrap items-center gap-2">
                    <Segmented
                        label="Lọc theo gói"
                        value={selectedTier}
                        onChange={setSelectedTier}
                        options={[
                            { id: 'ALL', label: 'Mọi gói' },
                            { id: 'FREE', label: 'Miễn phí' },
                            { id: 'PRO', label: 'PRO' },
                        ]}
                    />
                    <Segmented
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
                <div className={cn(adminSurface.panel, 'py-20 flex items-center justify-center gap-3 text-sm text-admin-muted')}>
                    <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.5} />
                    Đang tải danh sách thành viên
                </div>
            ) : isError ? (
                <AdminEmpty
                    title="Không tải được danh sách thành viên"
                    description="Kiểm tra kết nối tới server rồi thử lại."
                    action={
                        <button onClick={fetchUsers} className={adminButton.secondary}>
                            Thử lại
                        </button>
                    }
                />
            ) : filteredUsers.length === 0 ? (
                <AdminEmpty title="Không có thành viên khớp bộ lọc" description="Đổi từ khoá hoặc bỏ bớt bộ lọc." />
            ) : (
                <div className={cn(adminSurface.panel, 'overflow-hidden')}>
                    {/* Desktop table */}
                    <div className="hidden md:block overflow-x-auto">
                        <table className="w-full border-collapse">
                            <thead>
                                <tr>
                                    <th className={cn(adminSurface.tableHead, 'pl-6')}>Thành viên</th>
                                    <th className={adminSurface.tableHead}>Email</th>
                                    <th className={adminSurface.tableHead}>Vai trò</th>
                                    <th className={adminSurface.tableHead}>Gói</th>
                                    <th className={cn(adminSurface.tableHead, 'text-right pr-6')}>Thao tác</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredUsers.map((user) => {
                                    const isPro = user.tier === 'PRO';
                                    const isAdmin = user.role === 'ADMIN';
                                    const isUpdating = updatingUserId === user.id;

                                    return (
                                        <tr key={user.id} className={adminSurface.row}>
                                            <td className={cn(adminSurface.tableCell, 'pl-6')}>
                                                <div className="flex items-center gap-3">
                                                    <UserAvatar user={user} />
                                                    <div className="min-w-0">
                                                        <p className="text-sm text-admin-text truncate">{user.name || 'Chưa đặt tên'}</p>
                                                        <p className="font-admin-mono text-xs text-admin-muted truncate max-w-[220px]">{user.id}</p>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className={adminSurface.tableCell}>{user.email}</td>
                                            <td className={adminSurface.tableCell}>{isAdmin ? 'Quản trị' : 'Người dùng'}</td>
                                            <td className={adminSurface.tableCell}>
                                                <TierLabel isPro={isPro} />
                                            </td>
                                            <td className={cn(adminSurface.tableCell, 'text-right pr-6')}>
                                                {isAdmin ? (
                                                    <span className="text-xs text-admin-muted">Không đổi gói quản trị</span>
                                                ) : (
                                                    <TierButton
                                                        isPro={isPro}
                                                        isUpdating={isUpdating}
                                                        onClick={() => handleUpdateTier(user.id, user.tier as UserTier | undefined)}
                                                    />
                                                )}
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>

                    {/* Mobile cards */}
                    <div className="divide-y divide-admin-line md:hidden">
                        {filteredUsers.map((user) => {
                            const isPro = user.tier === 'PRO';
                            const isAdmin = user.role === 'ADMIN';
                            const isUpdating = updatingUserId === user.id;

                            return (
                                <div key={user.id} className="p-4 space-y-3">
                                    <div className="flex items-start justify-between gap-3">
                                        <div className="flex items-center gap-3 min-w-0">
                                            <UserAvatar user={user} />
                                            <div className="min-w-0">
                                                <p className="text-sm text-admin-text truncate">{user.name || 'Chưa đặt tên'}</p>
                                                <p className="text-xs text-admin-muted truncate">{user.email}</p>
                                            </div>
                                        </div>
                                        <span className="text-xs text-admin-muted shrink-0">{isAdmin ? 'Quản trị' : 'Người dùng'}</span>
                                    </div>

                                    <div className="flex items-center justify-between">
                                        <TierLabel isPro={isPro} />
                                        {isAdmin ? (
                                            <span className="text-xs text-admin-muted">Quản trị</span>
                                        ) : (
                                            <TierButton
                                                isPro={isPro}
                                                isUpdating={isUpdating}
                                                onClick={() => handleUpdateTier(user.id, user.tier)}
                                            />
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}
        </div>
    );
}
