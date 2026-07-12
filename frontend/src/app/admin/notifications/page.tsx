'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Bell, Send, User as UserIcon, Users, Info, AlertTriangle, Megaphone, Link as LinkIcon, Loader2, Search, X, Check, Image as ImageIcon, Upload } from 'lucide-react';
import { notificationService } from '@/features/notification/api/notification.service';
import { userService } from '@/features/profile/api/user.service';
import { apiClient } from '@/shared/lib/api/client';
import { User } from '@/types';
import { toast } from 'sonner';

export default function AdminNotificationsPage() {
    const [isLoading, setIsLoading] = useState(false);
    const [isFetchingUsers, setIsFetchingUsers] = useState(false);
    const [isUploading, setIsUploading] = useState(false);
    const [targetType, setTargetType] = useState<'ALL' | 'SPECIFIC'>('ALL');
    const [users, setUsers] = useState<User[]>([]);
    const [userSearch, setUserSearch] = useState('');
    const [isUserDropdownOpen, setIsUserDropdownOpen] = useState(false);
    const [selectedUser, setSelectedUser] = useState<User | null>(null);
    const dropdownRef = useRef<HTMLDivElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const [formData, setFormData] = useState({
        title: '',
        message: '',
        type: 'SYSTEM',
        targetUserId: '',
        linkUrl: '',
        iconUrl: '',
    });

    useEffect(() => {
        if (targetType === 'SPECIFIC' && users.length === 0) {
            fetchUsers();
        }
    }, [targetType]);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setIsUserDropdownOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const fetchUsers = async () => {
        setIsFetchingUsers(true);
        console.log('📡 [AdminNotifications] Fetching users list...');
        try {
            const response = await userService.getAllUsersForAdmin();
            console.log('✅ [AdminNotifications] Users response:', response);
            if (response.success && response.data) {
                setUsers(response.data);
            }
        } catch (error) {
            console.error('❌ [AdminNotifications] Failed to fetch users:', error);
            toast.error('Không thể tải danh sách người dùng');
        } finally {
            setIsFetchingUsers(false);
        }
    };

    const filteredUsers = users.filter(user => {
        const search = userSearch.toLowerCase();
        const nameMatch = user.name?.toLowerCase().includes(search) ?? false;
        const emailMatch = user.email?.toLowerCase().includes(search) ?? false;
        return nameMatch || emailMatch;
    });

    const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setIsUploading(true);
        const uploadToast = toast.loading('Đang tải ảnh lên...');
        try {
            // Upload thumbnail with explicit folder 'notifications'
            const response = await apiClient.uploadImage(file, 'notifications');
            if (response.success && response.data?.url) {
                setFormData(prev => ({ ...prev, iconUrl: response.data.url }));
                toast.success('Tải ảnh lên thành công!', { id: uploadToast });
            } else {
                toast.error('Tải ảnh thất bại', { id: uploadToast });
            }
        } catch (error) {
            console.error('Failed to upload image:', error);
            toast.error('Lỗi khi tải ảnh lên', { id: uploadToast });
        } finally {
            setIsUploading(false);
            if (fileInputRef.current) {
                fileInputRef.current.value = ''; // Reset file input
            }
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.title || !formData.message) {
            toast.error('Vui lòng điền đầy đủ tiêu đề và nội dung');
            return;
        }

        if (targetType === 'SPECIFIC' && !selectedUser) {
            toast.error('Vui lòng chọn người nhận');
            return;
        }

        setIsLoading(true);
        try {
            await notificationService.sendAdminNotification({
                ...formData,
                targetUserId: targetType === 'ALL' ? 'ALL' : selectedUser?.id
            });
            toast.success('Thông báo đã được gửi thành công!');
            // Reset form
            setFormData({
                title: '',
                message: '',
                type: 'SYSTEM',
                targetUserId: '',
                linkUrl: '',
                iconUrl: ''
            });
            setSelectedUser(null);
            setUserSearch('');
        } catch (error) {
            console.error('Failed to send notification:', error);
            toast.error('Gửi thông báo thất bại. Vui lòng thử lại.');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="max-w-4xl mx-auto pb-20">
            <div className="flex items-center gap-4 mb-8">
                <div className="w-12 h-12 rounded-2xl bg-[#e50914]/10 flex items-center justify-center border border-[#e50914]/20 shadow-[0_0_20px_rgba(229,9,20,0.1)]">
                    <Bell className="w-6 h-6 text-[#e50914]" />
                </div>
                <div>
                    <h1 className="text-2xl font-bold text-white">Gửi thông báo hệ thống</h1>
                    <p className="text-zinc-400 text-sm">Gửi thông báo thủ công tới toàn bộ người dùng hoặc một cá nhân cụ thể.</p>
                </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
                {/* Target Selection */}
                <div className="grid grid-cols-2 gap-4">
                    <button
                        type="button"
                        onClick={() => setTargetType('ALL')}
                        className={`flex flex-col items-center justify-center p-6 rounded-2xl border transition-all duration-300 ${
                            targetType === 'ALL' 
                            ? 'bg-[#e50914]/10 border-[#e50914]/50 shadow-[0_0_30px_rgba(229,9,20,0.1)]' 
                            : 'bg-[#18181b] border-white/5 hover:border-white/10'
                        }`}
                    >
                        <Users className={`w-8 h-8 mb-3 ${targetType === 'ALL' ? 'text-[#e50914]' : 'text-zinc-500'}`} />
                        <span className={`font-bold ${targetType === 'ALL' ? 'text-white' : 'text-zinc-400'}`}>Tất cả người dùng</span>
                        <span className="text-[11px] text-zinc-500 mt-1 italic text-center">Gửi tới mọi tài khoản trên hệ thống</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => setTargetType('SPECIFIC')}
                        className={`flex flex-col items-center justify-center p-6 rounded-2xl border transition-all duration-300 ${
                            targetType === 'SPECIFIC' 
                            ? 'bg-[#e50914]/10 border-[#e50914]/50 shadow-[0_0_30px_rgba(229,9,20,0.1)]' 
                            : 'bg-[#18181b] border-white/5 hover:border-white/10'
                        }`}
                    >
                        <UserIcon className={`w-8 h-8 mb-3 ${targetType === 'SPECIFIC' ? 'text-[#e50914]' : 'text-zinc-500'}`} />
                        <span className={`font-bold ${targetType === 'SPECIFIC' ? 'text-white' : 'text-zinc-400'}`}>Người dùng cụ thể</span>
                        <span className="text-[11px] text-zinc-500 mt-1 italic text-center">Gửi theo User ID cụ thể</span>
                    </button>
                </div>

                {/* Specific User Search & Select */}
                {targetType === 'SPECIFIC' && (
                    <div className="space-y-2 animate-in fade-in slide-in-from-top-4 duration-300 relative" ref={dropdownRef}>
                        <label className="text-sm font-semibold text-zinc-300 flex items-center gap-2">
                            <UserIcon className="w-4 h-4 text-zinc-500" />
                            Chọn người nhận
                        </label>
                        
                        <div className="relative">
                            <div 
                                onClick={() => setIsUserDropdownOpen(!isUserDropdownOpen)}
                                className="w-full bg-[#18181b] border border-white/5 rounded-xl px-4 py-3 text-white focus:border-[#e50914]/50 transition-all cursor-pointer flex items-center justify-between"
                            >
                                {selectedUser ? (
                                    <div className="flex items-center gap-2">
                                        <div className="w-6 h-6 rounded-full bg-zinc-800 overflow-hidden border border-white/10">
                                            {selectedUser.avatar ? (
                                                <img src={selectedUser.avatar} alt="" className="w-full h-full object-cover" />
                                            ) : (
                                                <div className="w-full h-full flex items-center justify-center text-[10px] font-bold">
                                                    {selectedUser.name?.[0] || selectedUser.email[0]}
                                                </div>
                                            )}
                                        </div>
                                        <span className="font-medium">{selectedUser.name || selectedUser.email}</span>
                                        <span className="text-xs text-zinc-500">({selectedUser.email})</span>
                                    </div>
                                ) : (
                                    <span className="text-zinc-600">Chọn một người dùng...</span>
                                )}
                                <Search className="w-4 h-4 text-zinc-500" />
                            </div>

                            {isUserDropdownOpen && (
                                <div className="absolute top-full left-0 w-full mt-2 bg-[#18181b] border border-white/10 rounded-xl shadow-2xl z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
                                    <div className="p-2 border-b border-white/5">
                                        <div className="relative">
                                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                                            <input
                                                type="text"
                                                autoFocus
                                                value={userSearch}
                                                onChange={(e) => setUserSearch(e.target.value)}
                                                placeholder="Tìm theo tên hoặc email..."
                                                className="w-full bg-[#09090b] border border-white/5 rounded-lg pl-10 pr-4 py-2 text-sm text-white focus:outline-none focus:border-[#e50914]/30"
                                            />
                                        </div>
                                    </div>
                                    <div className="max-h-[300px] overflow-y-auto page-content-scroll">
                                        {isFetchingUsers ? (
                                            <div className="p-8 flex flex-col items-center justify-center gap-3">
                                                <Loader2 className="w-6 h-6 text-[#e50914] animate-spin" />
                                                <span className="text-xs text-zinc-500">Đang tải danh sách...</span>
                                            </div>
                                        ) : filteredUsers.length > 0 ? (
                                            filteredUsers.map((user) => (
                                                <div
                                                    key={user.id}
                                                    onClick={() => {
                                                        setSelectedUser(user);
                                                        setIsUserDropdownOpen(false);
                                                    }}
                                                    className={`flex items-center justify-between px-4 py-3 cursor-pointer transition-colors ${
                                                        selectedUser?.id === user.id ? 'bg-[#e50914]/10' : 'hover:bg-white/5'
                                                    }`}
                                                >
                                                    <div className="flex items-center gap-3">
                                                        <div className="w-8 h-8 rounded-full bg-zinc-800 overflow-hidden border border-white/10">
                                                            {user.avatar ? (
                                                                <img src={user.avatar} alt="" className="w-full h-full object-cover" />
                                                            ) : (
                                                                <div className="w-full h-full flex items-center justify-center text-[10px] font-bold">
                                                                    {user.name?.[0] || user.email[0]}
                                                                </div>
                                                            )}
                                                        </div>
                                                        <div className="flex flex-col">
                                                            <span className="text-sm font-medium text-white">{user.name || 'Người dùng'}</span>
                                                            <span className="text-[10px] text-zinc-500">{user.email}</span>
                                                        </div>
                                                    </div>
                                                    {selectedUser?.id === user.id && <Check className="w-4 h-4 text-[#e50914]" />}
                                                </div>
                                            ))
                                        ) : (
                                            <div className="p-8 text-center">
                                                <p className="text-sm text-zinc-500">Không tìm thấy người dùng nào</p>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                )}

                <div className="bg-[#18181b] border border-white/5 rounded-2xl p-8 space-y-6 shadow-xl">
                    {/* Type Selection */}
                    <div className="space-y-4">
                        <label className="text-sm font-semibold text-zinc-300">Loại thông báo</label>
                        <div className="grid grid-cols-3 gap-3">
                            {[
                                { id: 'SYSTEM', label: 'Hệ thống', icon: Info, color: 'text-blue-400' },
                                { id: 'ANNOUNCEMENT', label: 'Thông báo', icon: Megaphone, color: 'text-amber-400' },
                                { id: 'ALERT', label: 'Cảnh báo', icon: AlertTriangle, color: 'text-red-400' }
                            ].map((type) => (
                                <button
                                    key={type.id}
                                    type="button"
                                    onClick={() => setFormData({ ...formData, type: type.id })}
                                    className={`flex items-center gap-2 px-4 py-3 rounded-xl border transition-all ${
                                        formData.type === type.id 
                                        ? 'bg-white/5 border-white/20 text-white' 
                                        : 'bg-transparent border-white/5 text-zinc-500 hover:border-white/10'
                                    }`}
                                >
                                    <type.icon className={`w-4 h-4 ${formData.type === type.id ? type.color : 'text-zinc-600'}`} />
                                    <span className="text-sm font-medium">{type.label}</span>
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Title */}
                    <div className="space-y-2">
                        <label className="text-sm font-semibold text-zinc-300">Tiêu đề</label>
                        <input
                            type="text"
                            value={formData.title}
                            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                            placeholder="Tiêu đề thông báo..."
                            className="w-full bg-[#09090b] border border-white/5 rounded-xl px-4 py-3 text-white placeholder:text-zinc-600 focus:outline-none focus:border-[#e50914]/50 transition-colors"
                        />
                    </div>

                    {/* Message */}
                    <div className="space-y-2">
                        <label className="text-sm font-semibold text-zinc-300">Nội dung thông báo</label>
                        <textarea
                            value={formData.message}
                            onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                            placeholder="Nhập nội dung thông báo chi tiết tại đây..."
                            rows={4}
                            className="w-full bg-[#09090b] border border-white/5 rounded-xl px-4 py-3 text-white placeholder:text-zinc-600 focus:outline-none focus:border-[#e50914]/50 transition-colors resize-none"
                        />
                    </div>

                    {/* Link URL */}
                    <div className="space-y-2">
                        <label className="text-sm font-semibold text-zinc-300 flex items-center gap-2">
                            <LinkIcon className="w-4 h-4 text-zinc-500" />
                            Đường dẫn hành động (Link URL) - Tùy chọn
                        </label>
                        <input
                            type="text"
                            value={formData.linkUrl}
                            onChange={(e) => setFormData({ ...formData, linkUrl: e.target.value })}
                            placeholder="Ví dụ: /movies/ten-phim hoặc https://..."
                            className="w-full bg-[#09090b] border border-white/5 rounded-xl px-4 py-3 text-white placeholder:text-zinc-600 focus:outline-none focus:border-[#e50914]/50 transition-colors"
                        />
                        <p className="text-[11px] text-zinc-500 italic">Khi người dùng bấm vào thông báo sẽ được dẫn tới trang này.</p>
                    </div>

                    {/* Image URL / Upload */}
                    <div className="space-y-2">
                        <label className="text-sm font-semibold text-zinc-300 flex items-center gap-2">
                            <ImageIcon className="w-4 h-4 text-zinc-500" />
                            Ảnh đại diện thông báo (Icon URL) - Tùy chọn
                        </label>
                        <div className="flex gap-3">
                            <div className="relative flex-1">
                                <input
                                    type="text"
                                    value={formData.iconUrl}
                                    onChange={(e) => setFormData({ ...formData, iconUrl: e.target.value })}
                                    placeholder="Đường dẫn ảnh trực tiếp hoặc tải ảnh lên..."
                                    className="w-full bg-[#09090b] border border-white/5 rounded-xl px-4 py-3 text-white placeholder:text-zinc-600 focus:outline-none focus:border-[#e50914]/50 transition-colors"
                                />
                                {formData.iconUrl && (
                                    <button 
                                        type="button" 
                                        onClick={() => setFormData({ ...formData, iconUrl: '' })} 
                                        className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white"
                                    >
                                        <X className="w-4 h-4" />
                                    </button>
                                )}
                            </div>
                            <input
                                type="file"
                                ref={fileInputRef}
                                onChange={handleImageUpload}
                                className="hidden"
                                accept="image/*"
                            />
                            <button
                                type="button"
                                disabled={isUploading}
                                onClick={() => fileInputRef.current?.click()}
                                className="flex items-center gap-2 px-5 py-3 bg-zinc-900 border border-white/5 hover:bg-zinc-800 disabled:bg-zinc-950 text-white rounded-xl transition-all cursor-pointer whitespace-nowrap text-sm font-semibold"
                            >
                                {isUploading ? (
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                ) : (
                                    <Upload className="w-4 h-4" />
                                )}
                                <span>Tải ảnh lên</span>
                            </button>
                        </div>
                        {formData.iconUrl && (
                            <div className="mt-2 flex items-center gap-3 bg-[#0a0a0b] border border-white/5 p-3 rounded-xl w-fit">
                                <div className="w-12 h-12 rounded-lg overflow-hidden border border-white/10 bg-zinc-900 flex items-center justify-center">
                                    <img src={formData.iconUrl} alt="Preview" className="w-full h-full object-cover" />
                                </div>
                                <div className="text-xs">
                                    <p className="text-zinc-300 font-medium">Xem trước ảnh</p>
                                    <p className="text-zinc-500 font-mono truncate max-w-xs">{formData.iconUrl}</p>
                                </div>
                            </div>
                        )}
                        <p className="text-[11px] text-zinc-500 italic">Ảnh này sẽ xuất hiện tại vị trí icon của thông báo khi hiển thị cho người dùng.</p>
                    </div>
                </div>

                <div className="flex justify-end pt-4">
                    <button
                        type="submit"
                        disabled={isLoading}
                        className="flex items-center gap-2 bg-[#e50914] hover:bg-[#b20710] disabled:bg-zinc-800 disabled:text-zinc-500 text-white px-8 py-4 rounded-xl font-bold transition-all duration-300 hover:scale-[1.02] active:scale-[0.98] shadow-[0_10px_30px_rgba(229,9,20,0.2)]"
                    >
                        {isLoading ? (
                            <Loader2 className="w-5 h-5 animate-spin" />
                        ) : (
                            <Send className="w-5 h-5" />
                        )}
                        {isLoading ? 'Đang xử lý...' : 'Bắn thông báo ngay'}
                    </button>
                </div>
            </form>
        </div>
    );
}
