'use client';

import React from 'react';
import { motion, Variants } from 'framer-motion';
import { 
    Users, 
    Film, 
    PlayCircle, 
    TrendingUp, 
    ArrowUpRight,
    ArrowDownRight,
    Activity,
    Clock,
    Eye,
    Send,
    Loader2
} from 'lucide-react';
import { cn } from '@/shared/lib/utils';
import { apiClient } from '@/shared/lib/api';

const stats = [
    { name: 'Tổng lượt xem', value: '2.4M', change: '+12.5%', icon: Eye, trend: 'up' },
    { name: 'Phim & Series', value: '1,284', change: '+48', icon: Film, trend: 'up' },
    { name: 'Người dùng active', value: '85.2K', change: '+5.2%', icon: Users, trend: 'up' },
    { name: 'Thời gian xem TB', value: '42m', change: '-2.1%', icon: Clock, trend: 'down' },
];

const container: Variants = {
    hidden: { opacity: 0 },
    show: {
        opacity: 1,
        transition: {
            staggerChildren: 0.1
        }
    }
};

const item: Variants = {
    hidden: { opacity: 0, y: 20 },
    show: { 
        opacity: 1, 
        y: 0,
        transition: {
            type: "spring",
            stiffness: 100,
            damping: 15
        }
    }
};

export default function AdminOverviewPage() {
    const [isBackingUp, setIsBackingUp] = React.useState(false);
    const [backupStatus, setBackupStatus] = React.useState<{ type: 'success' | 'error'; message: string } | null>(null);
    const [statsData, setStatsData] = React.useState<any>(null);
    const [isLoadingStats, setIsLoadingStats] = React.useState(true);

    React.useEffect(() => {
        const fetchStats = async () => {
            try {
                const res = await apiClient.getAdminOverviewStats();
                if (res?.success) {
                    setStatsData(res.data);
                }
            } catch (error) {
                console.error("Failed to fetch dashboard stats", error);
            } finally {
                setIsLoadingStats(false);
            }
        };
        fetchStats();
    }, []);

    const handleTriggerBackup = async () => {
        try {
            setIsBackingUp(true);
            setBackupStatus(null);
            const res = (await apiClient.triggerBackupTelegram()) as any;
            if (res?.success) {
                setBackupStatus({
                    type: 'success',
                    message: '✅ Đã sao lưu DB & gửi Telegram thành công!',
                });
            } else {
                setBackupStatus({
                    type: 'error',
                    message: res?.message || '⚠️ Chưa cấu hình Telegram Token/Chat ID.',
                });
            }
        } catch (err: any) {
            setBackupStatus({
                type: 'error',
                message: err?.message || '❌ Không thể kết nối tới server.',
            });
        } finally {
            setIsBackingUp(false);
        }
    };

    const displayStats = statsData?.stats || [
        { name: 'Tổng lượt xem', value: '...', change: 'Live', trend: 'up' },
        { name: 'Phim & Series', value: '...', change: 'Live', trend: 'up' },
        { name: 'Người dùng active', value: '...', change: 'Live', trend: 'up' },
        { name: 'Thời gian xem TB', value: '...', change: 'Live', trend: 'up' },
    ];

    const displayActivities = statsData?.activities || [];

    return (
        <div className="space-y-8">
            {/* Header Section */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <motion.h1 
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        className="text-3xl font-black tracking-tight text-white mb-2"
                    >
                        Dashboard Tổng quan
                    </motion.h1>
                    <motion.p 
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.1 }}
                        className="text-zinc-500 text-sm font-medium"
                    >
                        Chào mừng trở lại, quản trị viên. Dưới đây là hiệu suất hệ thống (cập nhật theo thời gian thực).
                    </motion.p>
                </div>

                {/* Manual Telegram Backup Button */}
                <div className="flex flex-col sm:items-end gap-2">
                    <button
                        onClick={handleTriggerBackup}
                        disabled={isBackingUp}
                        className="flex items-center justify-center gap-2 bg-[#1e1e22] hover:bg-[#28282e] text-white border border-white/10 hover:border-white/20 px-4 py-2.5 rounded-xl font-bold text-xs transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shrink-0 shadow-md"
                    >
                        {isBackingUp ? (
                            <>
                                <Loader2 className="w-4 h-4 animate-spin text-blue-400" />
                                <span>Đang sao lưu & gửi Telegram...</span>
                            </>
                        ) : (
                            <>
                                <Send className="w-4 h-4 text-blue-400" />
                                <span>Sao lưu DB sang Telegram</span>
                            </>
                        )}
                    </button>
                    {backupStatus && (
                        <p className={cn(
                            "text-xs font-medium px-2.5 py-1 rounded-md",
                            backupStatus.type === 'success' ? "bg-green-500/10 text-green-400 border border-green-500/20" : "bg-red-500/10 text-red-400 border border-red-500/20"
                        )}>
                            {backupStatus.message}
                        </p>
                    )}
                </div>
            </div>

            {/* Stats Grid */}
            <motion.div 
                variants={container}
                initial="hidden"
                animate="show"
                className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6"
            >
                {displayStats.map((stat: any, index: number) => {
                    // Map generic icon names or index to actual lucide icons if needed
                    let IconComponent = Eye;
                    if (stat.name === 'Phim & Series') IconComponent = Film;
                    if (stat.name === 'Người dùng active') IconComponent = Users;
                    if (stat.name === 'Thời gian xem TB') IconComponent = Clock;
                    
                    return (
                        <motion.div 
                            key={stat.name}
                            variants={item}
                            className="bg-[#121214] border border-white/5 p-6 rounded-2xl hover:border-[#e50914]/30 transition-all duration-300 group relative overflow-hidden"
                        >
                            {isLoadingStats && (
                                <div className="absolute inset-0 bg-[#121214]/50 backdrop-blur-sm flex items-center justify-center z-10">
                                    <Loader2 className="w-5 h-5 text-[#e50914] animate-spin" />
                                </div>
                            )}
                            <div className="flex items-start justify-between mb-4">
                                <div className="p-2.5 bg-white/5 rounded-xl group-hover:bg-[#e50914]/10 transition-colors">
                                    <IconComponent className="w-5 h-5 text-zinc-400 group-hover:text-[#e50914] transition-colors" />
                                </div>
                                <div className={cn(
                                    "flex items-center gap-1 px-2 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider",
                                    stat.trend === 'up' ? "bg-green-500/10 text-green-500" : "bg-red-500/10 text-red-500"
                                )}>
                                    {stat.trend === 'up' ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
                                    {stat.change}
                                </div>
                            </div>
                            <div className="space-y-1">
                                <h3 className="text-zinc-500 text-xs font-bold uppercase tracking-widest">{stat.name}</h3>
                                <p className="text-3xl font-black text-white font-mono tracking-tighter">
                                    {stat.value}
                                </p>
                            </div>
                        </motion.div>
                    );
                })}
            </motion.div>

            {/* Main Content Grid (Bento Style) */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Large Activity Chart Placeholder */}
                <motion.div 
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.4 }}
                    className="lg:col-span-2 bg-[#121214] border border-white/5 rounded-3xl p-8 relative overflow-hidden"
                >
                    <div className="flex items-center justify-between mb-8">
                        <div>
                            <h2 className="text-xl font-bold text-white mb-1">Lưu lượng lượt xem</h2>
                            <p className="text-zinc-500 text-xs font-medium">Đang phát triển (chưa có dữ liệu theo giờ)</p>
                        </div>
                        <div className="flex items-center gap-2">
                             <div className="flex items-center gap-2 px-3 py-1.5 bg-white/5 rounded-lg text-xs font-medium text-zinc-400 opacity-50">
                                <div className="w-2 h-2 bg-zinc-500 rounded-full" />
                                <span>Tạm ngưng</span>
                             </div>
                        </div>
                    </div>
                    
                    {/* Visual Placeholder for a chart */}
                    <div className="h-64 w-full flex items-end gap-2 px-2 opacity-20">
                        {[40, 60, 45, 80, 55, 90, 100, 75, 50, 65, 85, 40, 55, 70, 45, 90, 100, 120, 110, 80, 60, 45, 30].map((h, i) => (
                            <motion.div 
                                key={i}
                                initial={{ height: 0 }}
                                animate={{ height: `${h}%` }}
                                transition={{ delay: 0.5 + i * 0.02, duration: 1 }}
                                className={cn(
                                    "flex-1 bg-gradient-to-t rounded-t-sm",
                                    i === 17 ? "from-[#e50914] to-[#f87171]" : "from-white/5 to-white/10"
                                )}
                            />
                        ))}
                    </div>
                    <div className="flex justify-between mt-4 px-2 text-[10px] text-zinc-600 font-bold uppercase tracking-widest opacity-20">
                        <span>00:00</span>
                        <span>06:00</span>
                        <span>12:00</span>
                        <span>18:00</span>
                        <span>23:59</span>
                    </div>
                </motion.div>

                {/* Side Activity List */}
                <motion.div 
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.5 }}
                    className="bg-[#121214] border border-white/5 rounded-3xl p-8 relative overflow-hidden"
                >
                    {isLoadingStats && (
                        <div className="absolute inset-0 bg-[#121214]/50 backdrop-blur-sm flex items-center justify-center z-10">
                            <Loader2 className="w-5 h-5 text-[#e50914] animate-spin" />
                        </div>
                    )}
                    <h2 className="text-xl font-bold text-white mb-6">Hoạt động gần đây</h2>
                    <div className="space-y-6">
                        {displayActivities.length > 0 ? displayActivities.map((activity: any, i: number) => {
                            // Calculate simple relative time
                            const timeObj = new Date(activity.time);
                            const now = new Date();
                            const diffMs = now.getTime() - timeObj.getTime();
                            const diffMins = Math.round(diffMs / 60000);
                            const diffHrs = Math.round(diffMins / 60);
                            const timeStr = diffMins < 60 ? `${diffMins} phút trước` : diffHrs < 24 ? `${diffHrs} giờ trước` : `${Math.round(diffHrs/24)} ngày trước`;

                            return (
                                <div key={i} className="flex gap-4">
                                    <div className={cn("w-1 h-10 rounded-full", activity.color)} />
                                    <div className="space-y-1">
                                        <p className="text-sm text-zinc-300 font-medium line-clamp-2">
                                            <span className="text-white font-bold">{activity.user}</span> {activity.action}
                                        </p>
                                        <div className="flex items-center gap-2 text-[10px] text-zinc-500 font-bold uppercase tracking-wider">
                                            <Clock className="w-3 h-3" />
                                            {timeStr}
                                        </div>
                                    </div>
                                </div>
                            );
                        }) : (
                            <p className="text-sm text-zinc-500">Chưa có hoạt động nào gần đây.</p>
                        )}
                    </div>
                    <button className="w-full mt-10 py-3 bg-white/5 hover:bg-white/10 text-white rounded-xl text-xs font-bold uppercase tracking-widest transition-all">
                        Xem tất cả nhật ký
                    </button>
                </motion.div>
            </div>
        </div>
    );
}
