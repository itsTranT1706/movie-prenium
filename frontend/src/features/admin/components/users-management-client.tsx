'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
    Users, 
    Search, 
    Loader2, 
    RefreshCw, 
    Shield, 
    ShieldAlert, 
    Sparkles, 
    ArrowUpRight, 
    Check, 
    AlertCircle,
    UserCheck,
    UserX,
    TrendingUp,
    Calendar,
    Mail
} from 'lucide-react';
import { apiClient } from '@/shared/lib/api';
import { toast } from 'sonner';
import { cn } from '@/shared/lib/utils';
import { User, UserTier } from '@/types';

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
                toast.success(`Đã ${actionText} thành công cho người dùng!`);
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
            {/* Header Section */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-black tracking-tight text-white mb-2 flex items-center gap-3">
                        <Users className="w-8 h-8 text-[#e50914]" />
                        Quản Lý Thành Viên
                    </h1>
                    <p className="text-zinc-500 text-sm font-medium">
                        Xem danh sách thành viên, nâng cấp gói dịch vụ PRO và quản lý quyền hạn tài khoản.
                    </p>
                </div>
                <div className="flex items-center gap-3 self-end md:self-auto">
                    <button 
                        onClick={fetchUsers}
                        className="p-3 bg-[#121214] border border-white/5 rounded-xl text-zinc-400 hover:text-white transition-all disabled:opacity-50 flex items-center gap-2 hover:bg-white/5 active:scale-95"
                        disabled={isLoading}
                    >
                        <RefreshCw className={cn("w-4 h-4", isLoading && "animate-spin")} />
                        <span className="text-xs font-bold uppercase tracking-wider hidden sm:inline">Làm mới</span>
                    </button>
                </div>
            </div>

            {/* Quick Stats Grid */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                    { name: 'Tổng thành viên', value: totalUsers, icon: Users, color: 'text-zinc-400', bg: 'bg-zinc-500/10' },
                    { name: 'Tài khoản PRO 🚀', value: proUsers, icon: Sparkles, color: 'text-amber-500', bg: 'bg-amber-500/10', border: 'border-amber-500/20' },
                    { name: 'Tài khoản FREE', value: freeUsers, icon: UserX, color: 'text-zinc-400', bg: 'bg-zinc-500/10' },
                    { name: 'Quản trị viên', value: adminUsers, icon: ShieldAlert, color: 'text-red-500', bg: 'bg-red-500/10' }
                ].map((stat, idx) => (
                    <div 
                        key={idx}
                        className={cn(
                            "bg-[#121214] border border-white/5 p-5 rounded-2xl flex items-center justify-between group hover:border-white/10 transition-all duration-300",
                            stat.border
                        )}
                    >
                        <div className="space-y-1">
                            <span className="text-zinc-500 text-[10px] font-bold uppercase tracking-widest block">{stat.name}</span>
                            <span className="text-2xl font-black text-white font-mono tracking-tight">{stat.value}</span>
                        </div>
                        <div className={cn("p-2.5 rounded-xl transition-colors", stat.bg)}>
                            <stat.icon className={cn("w-5 h-5", stat.color)} />
                        </div>
                    </div>
                ))}
            </div>

            {/* Control Bar */}
            <div className="bg-[#121214] border border-white/5 rounded-2xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
                {/* Search */}
                <div className="relative flex-1 max-w-md">
                    <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                    <input 
                        type="text" 
                        placeholder="Tìm theo tên, email hoặc ID..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full bg-[#1b1b1f] border border-white/5 rounded-xl py-2.5 pl-10 pr-4 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-[#e50914]/50 focus:ring-1 focus:ring-[#e50914]/20 transition-all font-medium"
                    />
                </div>

                {/* Filters */}
                <div className="flex flex-wrap items-center gap-3">
                    {/* Tier Filter */}
                    <div className="flex items-center gap-1.5 p-1 bg-[#1b1b1f] border border-white/5 rounded-xl">
                        {[
                            { id: 'ALL', label: 'Tất cả Gói' },
                            { id: 'FREE', label: 'FREE' },
                            { id: 'PRO', label: 'PRO' }
                        ].map(t => (
                            <button
                                key={t.id}
                                onClick={() => setSelectedTier(t.id as any)}
                                className={cn(
                                    "px-3 py-1.5 text-xs font-bold rounded-lg transition-all",
                                    selectedTier === t.id 
                                        ? "bg-white/10 text-white" 
                                        : "text-zinc-500 hover:text-zinc-300"
                                )}
                            >
                                {t.label}
                            </button>
                        ))}
                    </div>

                    {/* Role Filter */}
                    <div className="flex items-center gap-1.5 p-1 bg-[#1b1b1f] border border-white/5 rounded-xl">
                        {[
                            { id: 'ALL', label: 'Tất cả Vai trò' },
                            { id: 'USER', label: 'USER' },
                            { id: 'ADMIN', label: 'ADMIN' }
                        ].map(r => (
                            <button
                                key={r.id}
                                onClick={() => setSelectedRole(r.id as any)}
                                className={cn(
                                    "px-3 py-1.5 text-xs font-bold rounded-lg transition-all",
                                    selectedRole === r.id 
                                        ? "bg-white/10 text-white" 
                                        : "text-zinc-500 hover:text-zinc-300"
                                )}
                            >
                                {r.label}
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            {/* Users List / Table */}
            {isLoading && users.length === 0 ? (
                <div className="py-24 flex flex-col items-center justify-center gap-4 text-zinc-500 bg-[#121214] border border-white/5 rounded-3xl">
                    <Loader2 className="w-10 h-10 animate-spin text-[#e50914]" />
                    <p className="text-sm font-medium">Đang tải danh sách thành viên...</p>
                </div>
            ) : isError ? (
                <div className="py-24 flex flex-col items-center justify-center gap-4 text-zinc-500 bg-[#121214] border border-white/5 rounded-3xl">
                    <AlertCircle className="w-12 h-12 text-red-500/50" />
                    <p className="text-sm font-medium">Không thể tải dữ liệu thành viên.</p>
                    <button 
                        onClick={fetchUsers} 
                        className="px-6 py-2 bg-[#e50914] text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-all"
                    >
                        Thử lại
                    </button>
                </div>
            ) : filteredUsers.length === 0 ? (
                <div className="py-24 flex flex-col items-center justify-center gap-4 border border-dashed border-white/5 rounded-3xl bg-[#121214]/30">
                    <Users className="w-12 h-12 text-zinc-800" />
                    <p className="text-zinc-500 text-sm font-medium">Không tìm thấy thành viên phù hợp với bộ lọc.</p>
                </div>
            ) : (
                <div className="bg-[#121214] border border-white/5 rounded-3xl overflow-hidden shadow-xl">
                    {/* Desktop Table View */}
                    <div className="hidden md:block overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="border-b border-white/5 text-[10px] font-bold text-zinc-500 uppercase tracking-widest">
                                    <th className="py-4 px-6">Thành viên</th>
                                    <th className="py-4 px-6">Email / ID</th>
                                    <th className="py-4 px-6">Vai trò</th>
                                    <th className="py-4 px-6">Gói Dịch Vụ</th>
                                    <th className="py-4 px-6 text-right">Thao tác nâng cấp</th>
                                </tr>
                            </thead>
                            <tbody>
                                <AnimatePresence mode="popLayout">
                                    {filteredUsers.map((user) => {
                                        const isPro = user.tier === 'PRO';
                                        const isAdmin = user.role === 'ADMIN';
                                        const isUpdating = updatingUserId === user.id;

                                        return (
                                            <motion.tr 
                                                key={user.id}
                                                layout
                                                initial={{ opacity: 0, y: 4 }}
                                                animate={{ opacity: 1, y: 0 }}
                                                exit={{ opacity: 0, scale: 0.95 }}
                                                className="border-b border-white/5 hover:bg-white/[0.02] transition-colors"
                                            >
                                                {/* Profile Avatar & Name */}
                                                <td className="py-4 px-6">
                                                    <div className="flex items-center gap-3">
                                                        <div className="relative w-10 h-10 rounded-full bg-gradient-to-tr from-white/10 to-white/5 border border-white/10 flex items-center justify-center overflow-hidden flex-shrink-0">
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
                                                                <span className="text-sm font-black text-white uppercase">
                                                                    {(user.name || user.email).substring(0, 2)}
                                                                </span>
                                                            )}
                                                        </div>
                                                        <div>
                                                            <div className="text-sm font-bold text-white flex items-center gap-1.5">
                                                                {user.name || 'Chưa đặt tên'}
                                                                {isPro && (
                                                                    <motion.span 
                                                                        animate={{ scale: [1, 1.05, 1] }}
                                                                        transition={{ repeat: Infinity, duration: 2 }}
                                                                        className="px-1.5 py-0.5 bg-gradient-to-r from-amber-500 to-yellow-400 text-black text-[9px] font-black uppercase rounded-md tracking-wider flex items-center gap-0.5 shadow-sm"
                                                                    >
                                                                        <Sparkles className="w-2 h-2 fill-current" />
                                                                        PRO
                                                                    </motion.span>
                                                                )}
                                                            </div>
                                                            <span className="text-[10px] text-zinc-600 font-mono block">ID: {user.id}</span>
                                                        </div>
                                                    </div>
                                                </td>

                                                {/* Email */}
                                                <td className="py-4 px-6">
                                                    <div className="flex items-center gap-2 text-sm text-zinc-300">
                                                        <Mail className="w-3.5 h-3.5 text-zinc-500" />
                                                        <span className="font-medium">{user.email}</span>
                                                    </div>
                                                </td>

                                                {/* Role */}
                                                <td className="py-4 px-6">
                                                    {isAdmin ? (
                                                        <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-red-500/10 border border-red-500/20 text-red-500 text-xs font-bold rounded-lg">
                                                            <ShieldAlert className="w-3 h-3" />
                                                            ADMIN
                                                        </span>
                                                    ) : (
                                                        <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-white/5 border border-white/10 text-zinc-400 text-xs font-medium rounded-lg">
                                                            <Shield className="w-3 h-3" />
                                                            USER
                                                        </span>
                                                    )}
                                                </td>

                                                {/* Tier Label */}
                                                <td className="py-4 px-6">
                                                    {isPro ? (
                                                        <span className="inline-flex items-center gap-1 px-3 py-1 bg-amber-500/10 border border-amber-500/20 text-amber-500 text-xs font-black rounded-lg">
                                                            PRO ACCESS
                                                        </span>
                                                    ) : (
                                                        <span className="inline-flex items-center gap-1 px-3 py-1 bg-white/5 border border-white/10 text-zinc-500 text-xs font-bold rounded-lg">
                                                            FREE DECOY
                                                        </span>
                                                    )}
                                                </td>

                                                {/* Upgrade Switch */}
                                                <td className="py-4 px-6 text-right">
                                                    <div className="flex items-center justify-end gap-3">
                                                        {isAdmin ? (
                                                            <span className="text-xs text-zinc-600 font-medium italic">Không thể hạ cấp Admin</span>
                                                        ) : (
                                                            <button
                                                                onClick={() => handleUpdateTier(user.id, user.tier as UserTier | undefined)}
                                                                disabled={isUpdating}
                                                                className={cn(
                                                                    "px-4 py-2 text-xs font-black uppercase tracking-widest rounded-xl transition-all flex items-center gap-2 active:scale-95 shadow-md disabled:opacity-50 disabled:pointer-events-none",
                                                                    isPro 
                                                                        ? "bg-zinc-800 hover:bg-zinc-700 text-zinc-300 border border-white/5" 
                                                                        : "bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-600 hover:to-yellow-600 text-black"
                                                                )}
                                                            >
                                                                {isUpdating ? (
                                                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                                                ) : isPro ? (
                                                                    <>
                                                                        <UserX className="w-3.5 h-3.5" />
                                                                        <span>Hạ xuống FREE</span>
                                                                    </>
                                                                ) : (
                                                                    <>
                                                                        <UserCheck className="w-3.5 h-3.5" />
                                                                        <span>Duyệt Lên PRO</span>
                                                                    </>
                                                                )}
                                                            </button>
                                                        )}
                                                    </div>
                                                </td>
                                            </motion.tr>
                                        );
                                    })}
                                </AnimatePresence>
                            </tbody>
                        </table>
                    </div>

                    {/* Mobile/Tablet Card View */}
                    <div className="grid grid-cols-1 divide-y divide-white/5 md:hidden">
                        {filteredUsers.map((user) => {
                            const isPro = user.tier === 'PRO';
                            const isAdmin = user.role === 'ADMIN';
                            const isUpdating = updatingUserId === user.id;

                            return (
                                <div key={user.id} className="p-5 space-y-4 hover:bg-white/[0.01] transition-colors">
                                    <div className="flex items-start justify-between gap-3">
                                        <div className="flex items-center gap-3">
                                            <div className="relative w-11 h-11 rounded-full bg-gradient-to-tr from-white/10 to-white/5 border border-white/10 flex items-center justify-center overflow-hidden flex-shrink-0">
                                                {user.avatar ? (
                                                    <img 
                                                        src={user.avatar} 
                                                        alt={user.name || user.email} 
                                                        className="w-full h-full object-cover"
                                                    />
                                                ) : (
                                                    <span className="text-sm font-black text-white uppercase">
                                                        {(user.name || user.email).substring(0, 2)}
                                                    </span>
                                                )}
                                            </div>
                                            <div>
                                                <h4 className="text-sm font-bold text-white flex items-center gap-1.5">
                                                    {user.name || 'Chưa đặt tên'}
                                                    {isPro && (
                                                        <span className="px-1.5 py-0.5 bg-gradient-to-r from-amber-500 to-yellow-400 text-black text-[9px] font-black uppercase rounded-md tracking-wider flex items-center gap-0.5 shadow-sm">
                                                            <Sparkles className="w-2 h-2 fill-current" />
                                                            PRO
                                                        </span>
                                                    )}
                                                </h4>
                                                <p className="text-xs text-zinc-500 font-medium">{user.email}</p>
                                            </div>
                                        </div>

                                        <div className="flex flex-col gap-1 items-end">
                                            {isAdmin ? (
                                                <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-red-500/10 border border-red-500/20 text-red-500 text-[10px] font-bold rounded-md">
                                                    ADMIN
                                                </span>
                                            ) : (
                                                <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-white/5 border border-white/10 text-zinc-400 text-[10px] font-medium rounded-md">
                                                    USER
                                                </span>
                                            )}
                                        </div>
                                    </div>

                                    <div className="flex items-center justify-between border-t border-white/5 pt-3">
                                        <div className="text-[10px] text-zinc-500 uppercase tracking-widest font-bold">
                                            Gói: {isPro ? <span className="text-amber-500">PRO ACCESS</span> : <span className="text-zinc-600">FREE DECOY</span>}
                                        </div>

                                        {isAdmin ? (
                                            <span className="text-xs text-zinc-600 font-medium italic">Admin</span>
                                        ) : (
                                            <button
                                                onClick={() => handleUpdateTier(user.id, user.tier)}
                                                disabled={isUpdating}
                                                className={cn(
                                                    "px-3.5 py-2 text-xs font-black uppercase tracking-wider rounded-xl transition-all flex items-center gap-1.5 active:scale-95 shadow-md disabled:opacity-50",
                                                    isPro 
                                                        ? "bg-zinc-800 hover:bg-zinc-700 text-zinc-300 border border-white/5" 
                                                        : "bg-gradient-to-r from-amber-500 to-yellow-500 text-black"
                                                )}
                                            >
                                                {isUpdating ? (
                                                    <Loader2 className="w-3 animate-spin" />
                                                ) : isPro ? (
                                                    <>
                                                        <UserX className="w-3.5 h-3.5" />
                                                        <span>Xuống FREE</span>
                                                    </>
                                                ) : (
                                                    <>
                                                        <UserCheck className="w-3.5 h-3.5" />
                                                        <span>Lên PRO</span>
                                                    </>
                                                )}
                                            </button>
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
