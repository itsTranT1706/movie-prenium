'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Send, Loader2, Search, X, Check, Upload, ChevronDown } from 'lucide-react';
import { notificationService } from '@/features/notification/api/notification.service';
import { userService } from '@/features/profile/api/user.service';
import { apiClient } from '@/shared/lib/api/client';
import { User } from '@/types';
import { toast } from 'sonner';
import { cn } from '@/shared/lib/utils';
import { AdminPageHeader, AdminPanel, adminButton, adminField } from '@/features/admin/components/admin-ui';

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
                toast.success('Đã tải ảnh lên', { id: uploadToast });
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
            toast.success('Đã gửi thông báo');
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

    const optionCard = (active: boolean) =>
        cn(
            'flex flex-col items-start gap-1 p-4 rounded-xl border text-left transition-colors duration-150 ease-admin',
            active
                ? 'bg-admin-raised border-admin-secondary/40 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]'
                : 'bg-admin-card border-admin-line hover:border-admin-secondary/25'
        );

    const avatar = (u: User, size: string) => (
        <div className={cn(size, 'rounded-full bg-admin-raised border border-admin-line overflow-hidden shrink-0')}>
            {u.avatar ? (
                <img src={u.avatar} alt="" className="w-full h-full object-cover" />
            ) : (
                <div className="w-full h-full flex items-center justify-center text-xs text-admin-secondary">
                    {u.name?.[0] || u.email[0]}
                </div>
            )}
        </div>
    );

    return (
        <div className="max-w-3xl space-y-8 pb-20">
            <AdminPageHeader
                title="Gửi thông báo"
                description="Gửi thông báo thủ công tới mọi người dùng hoặc tới một tài khoản."
            />

            <form onSubmit={handleSubmit} className="space-y-6">
                <AdminPanel title="Người nhận">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <button type="button" aria-pressed={targetType === 'ALL'} onClick={() => setTargetType('ALL')} className={optionCard(targetType === 'ALL')}>
                            <span className="flex items-center gap-2 text-sm text-admin-text">
                                {targetType === 'ALL' && <span className="w-1.5 h-1.5 rounded-full bg-admin-accent" aria-hidden />}
                                Tất cả người dùng
                            </span>
                            <span className="text-xs text-admin-muted">Gửi tới mọi tài khoản trên hệ thống</span>
                        </button>
                        <button type="button" aria-pressed={targetType === 'SPECIFIC'} onClick={() => setTargetType('SPECIFIC')} className={optionCard(targetType === 'SPECIFIC')}>
                            <span className="flex items-center gap-2 text-sm text-admin-text">
                                {targetType === 'SPECIFIC' && <span className="w-1.5 h-1.5 rounded-full bg-admin-accent" aria-hidden />}
                                Một người dùng
                            </span>
                            <span className="text-xs text-admin-muted">Chọn người nhận theo tên hoặc email</span>
                        </button>
                    </div>

                    {targetType === 'SPECIFIC' && (
                        <div className="mt-5 relative" ref={dropdownRef}>
                            <span className={adminField.label}>Chọn người nhận</span>

                            <div className="relative">
                                <button
                                    type="button"
                                    onClick={() => setIsUserDropdownOpen(!isUserDropdownOpen)}
                                    aria-expanded={isUserDropdownOpen}
                                    className={cn(adminField.input, 'flex items-center justify-between text-left')}
                                >
                                    {selectedUser ? (
                                        <span className="flex items-center gap-2 min-w-0">
                                            {avatar(selectedUser, 'w-5 h-5')}
                                            <span className="truncate">{selectedUser.name || selectedUser.email}</span>
                                            <span className="text-xs text-admin-muted truncate">{selectedUser.email}</span>
                                        </span>
                                    ) : (
                                        <span className="text-admin-muted">Chọn một người dùng</span>
                                    )}
                                    <ChevronDown className="w-4 h-4 text-admin-muted shrink-0" strokeWidth={1.5} />
                                </button>

                                {isUserDropdownOpen && (
                                    <div className="absolute top-full left-0 w-full mt-2 bg-admin-card border border-admin-line rounded-xl shadow-[0_12px_32px_rgba(0,0,0,0.45)] z-50 overflow-hidden admin-rise-in">
                                        <div className="p-2 border-b border-admin-line">
                                            <div className="relative">
                                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-admin-muted pointer-events-none" strokeWidth={1.5} />
                                                <input
                                                    type="text"
                                                    autoFocus
                                                    value={userSearch}
                                                    onChange={(e) => setUserSearch(e.target.value)}
                                                    placeholder="Tìm theo tên hoặc email"
                                                    className={cn(adminField.input, 'pl-9')}
                                                />
                                            </div>
                                        </div>
                                        <div className="max-h-[300px] overflow-y-auto page-content-scroll p-1">
                                            {isFetchingUsers ? (
                                                <div className="py-8 flex items-center justify-center gap-2 text-sm text-admin-muted">
                                                    <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.5} />
                                                    Đang tải danh sách
                                                </div>
                                            ) : filteredUsers.length > 0 ? (
                                                filteredUsers.map((user) => (
                                                    <div
                                                        key={user.id}
                                                        onClick={() => {
                                                            setSelectedUser(user);
                                                            setIsUserDropdownOpen(false);
                                                        }}
                                                        className={cn(
                                                            'flex items-center justify-between gap-3 px-3 py-2 rounded-lg cursor-pointer transition-colors duration-150 ease-admin',
                                                            selectedUser?.id === user.id ? 'bg-admin-raised' : 'hover:bg-admin-raised/60'
                                                        )}
                                                    >
                                                        <div className="flex items-center gap-3 min-w-0">
                                                            {avatar(user, 'w-7 h-7')}
                                                            <div className="flex flex-col min-w-0">
                                                                <span className="text-sm text-admin-text truncate">{user.name || 'Người dùng'}</span>
                                                                <span className="text-xs text-admin-muted truncate">{user.email}</span>
                                                            </div>
                                                        </div>
                                                        {selectedUser?.id === user.id && <Check className="w-4 h-4 text-admin-text shrink-0" strokeWidth={1.5} />}
                                                    </div>
                                                ))
                                            ) : (
                                                <p className="py-8 text-center text-sm text-admin-muted">Không tìm thấy người dùng</p>
                                            )}
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                </AdminPanel>

                <AdminPanel title="Nội dung" bodyClassName="space-y-5">
                    <div>
                        <span className={adminField.label}>Loại thông báo</span>
                        <div className="grid grid-cols-3 gap-2">
                            {[
                                { id: 'SYSTEM', label: 'Hệ thống' },
                                { id: 'ANNOUNCEMENT', label: 'Thông báo' },
                                { id: 'ALERT', label: 'Cảnh báo' },
                            ].map((type) => (
                                <button
                                    key={type.id}
                                    type="button"
                                    aria-pressed={formData.type === type.id}
                                    onClick={() => setFormData({ ...formData, type: type.id })}
                                    className={cn(
                                        'h-9 px-3 rounded-lg border text-sm transition-colors duration-150 ease-admin',
                                        formData.type === type.id
                                            ? 'bg-admin-raised border-admin-secondary/40 text-admin-text'
                                            : 'bg-admin-card border-admin-line text-admin-secondary hover:text-admin-text'
                                    )}
                                >
                                    {type.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div>
                        <label htmlFor="notif-title" className={adminField.label}>Tiêu đề</label>
                        <input
                            id="notif-title"
                            type="text"
                            value={formData.title}
                            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                            placeholder="Tiêu đề thông báo"
                            className={adminField.input}
                        />
                    </div>

                    <div>
                        <label htmlFor="notif-message" className={adminField.label}>Nội dung</label>
                        <textarea
                            id="notif-message"
                            value={formData.message}
                            onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                            placeholder="Nội dung chi tiết"
                            rows={4}
                            className={cn(adminField.textarea, 'resize-none')}
                        />
                    </div>

                    <div>
                        <label htmlFor="notif-link" className={adminField.label}>Đường dẫn khi bấm (tuỳ chọn)</label>
                        <input
                            id="notif-link"
                            type="text"
                            value={formData.linkUrl}
                            onChange={(e) => setFormData({ ...formData, linkUrl: e.target.value })}
                            placeholder="/movies/ten-phim hoặc https://"
                            className={cn(adminField.input, 'font-admin-mono')}
                        />
                        <p className={adminField.hint}>Người dùng bấm vào thông báo sẽ được dẫn tới trang này.</p>
                    </div>

                    <div>
                        <label htmlFor="notif-icon" className={adminField.label}>Ảnh thông báo (tuỳ chọn)</label>
                        <div className="flex gap-2">
                            <div className="relative flex-1">
                                <input
                                    id="notif-icon"
                                    type="text"
                                    value={formData.iconUrl}
                                    onChange={(e) => setFormData({ ...formData, iconUrl: e.target.value })}
                                    placeholder="Dán đường dẫn ảnh hoặc tải ảnh lên"
                                    className={cn(adminField.input, 'pr-9')}
                                />
                                {formData.iconUrl && (
                                    <button
                                        type="button"
                                        onClick={() => setFormData({ ...formData, iconUrl: '' })}
                                        aria-label="Xoá ảnh"
                                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-admin-muted hover:text-admin-text transition-colors duration-150 ease-admin"
                                    >
                                        <X className="w-4 h-4" strokeWidth={1.5} />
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
                                className={adminButton.secondary}
                            >
                                {isUploading ? (
                                    <Loader2 className="w-4 h-4 animate-spin text-admin-muted" strokeWidth={1.5} />
                                ) : (
                                    <Upload className="w-4 h-4 text-admin-muted" strokeWidth={1.5} />
                                )}
                                <span>Tải ảnh lên</span>
                            </button>
                        </div>
                        {formData.iconUrl && (
                            <div className="mt-3 flex items-center gap-3 bg-admin-raised border border-admin-line p-3 rounded-xl w-fit max-w-full">
                                <div className="w-12 h-12 rounded-lg overflow-hidden border border-admin-line bg-admin-card shrink-0">
                                    <img src={formData.iconUrl} alt="Xem trước" className="w-full h-full object-cover" />
                                </div>
                                <div className="text-xs min-w-0">
                                    <p className="text-admin-secondary">Xem trước</p>
                                    <p className="text-admin-muted font-admin-mono truncate max-w-xs">{formData.iconUrl}</p>
                                </div>
                            </div>
                        )}
                        <p className={adminField.hint}>Ảnh hiện ở vị trí icon của thông báo.</p>
                    </div>
                </AdminPanel>

                <div className="flex justify-end">
                    <button type="submit" disabled={isLoading} className={adminButton.primary}>
                        {isLoading ? (
                            <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.5} />
                        ) : (
                            <Send className="w-4 h-4" strokeWidth={1.5} />
                        )}
                        {isLoading ? 'Đang gửi' : 'Gửi thông báo'}
                    </button>
                </div>
            </form>
        </div>
    );
}
