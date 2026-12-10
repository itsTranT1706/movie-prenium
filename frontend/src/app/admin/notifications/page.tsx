'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Send, Loader2, Search, X, Check, Upload, ChevronDown } from 'lucide-react';
import { notificationService } from '@/features/notification/api/notification.service';
import { userService } from '@/features/profile/api/user.service';
import { apiClient } from '@/shared/lib/api/client';
import { User } from '@/types';
import { toast } from 'sonner';
import { cn } from '@/shared/lib/utils';
import { AdminPageHeader } from '@/features/admin/components/admin-ui';
import { Avatar, AvatarFallback, AvatarImage } from '@/features/admin/ui/avatar';
import { Button } from '@/features/admin/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/features/admin/ui/card';
import { Field, FieldContent, FieldDescription, FieldGroup, FieldLabel, FieldTitle } from '@/features/admin/ui/field';
import { Input } from '@/features/admin/ui/input';
import { RadioGroup, RadioGroupItem } from '@/features/admin/ui/radio-group';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/features/admin/ui/select';
import { Textarea } from '@/features/admin/ui/textarea';

const NOTIFICATION_TYPES = [
    { value: 'SYSTEM', label: 'Hệ thống' },
    { value: 'ANNOUNCEMENT', label: 'Thông báo' },
    { value: 'ALERT', label: 'Cảnh báo' },
];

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

    const avatar = (u: User, size: string) => (
        <Avatar className={size}>
            {u.avatar && <AvatarImage src={u.avatar} alt="" />}
            <AvatarFallback className="text-xs">{u.name?.[0] || u.email[0]}</AvatarFallback>
        </Avatar>
    );

    return (
        <div className="max-w-3xl space-y-6 pb-20">
            <AdminPageHeader
                title="Gửi thông báo"
                description="Gửi thông báo thủ công tới mọi người dùng hoặc tới một tài khoản."
            />

            <form onSubmit={handleSubmit}>
                <Card>
                    <CardHeader>
                        <CardTitle>Người nhận</CardTitle>
                        <CardDescription>Chọn gửi cho toàn bộ hệ thống hoặc một tài khoản.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <FieldGroup>
                            <RadioGroup
                                value={targetType}
                                onValueChange={(value) => setTargetType(value as 'ALL' | 'SPECIFIC')}
                                className="grid-cols-1 sm:grid-cols-2"
                            >
                                <FieldLabel htmlFor="target-all">
                                    <Field orientation="horizontal">
                                        <FieldContent>
                                            <FieldTitle>Tất cả người dùng</FieldTitle>
                                            <FieldDescription>Gửi tới mọi tài khoản trên hệ thống</FieldDescription>
                                        </FieldContent>
                                        <RadioGroupItem value="ALL" id="target-all" />
                                    </Field>
                                </FieldLabel>
                                <FieldLabel htmlFor="target-specific">
                                    <Field orientation="horizontal">
                                        <FieldContent>
                                            <FieldTitle>Một người dùng</FieldTitle>
                                            <FieldDescription>Chọn người nhận theo tên hoặc email</FieldDescription>
                                        </FieldContent>
                                        <RadioGroupItem value="SPECIFIC" id="target-specific" />
                                    </Field>
                                </FieldLabel>
                            </RadioGroup>

                            {targetType === 'SPECIFIC' && (
                                <Field>
                                    <FieldLabel>Chọn người nhận</FieldLabel>
                                    <div className="relative" ref={dropdownRef}>
                                        <button
                                            type="button"
                                            onClick={() => setIsUserDropdownOpen(!isUserDropdownOpen)}
                                            aria-expanded={isUserDropdownOpen}
                                            className="flex h-9 w-full items-center justify-between gap-2 rounded-md border border-ad-input bg-ad-input/30 px-2.5 text-left text-sm shadow-xs outline-none hover:bg-ad-input/50 focus-visible:border-ad-ring focus-visible:ring-3 focus-visible:ring-ad-ring/50"
                                        >
                                            {selectedUser ? (
                                                <span className="flex min-w-0 items-center gap-2">
                                                    {avatar(selectedUser, 'size-5')}
                                                    <span className="truncate">{selectedUser.name || selectedUser.email}</span>
                                                    <span className="truncate text-xs text-ad-muted-foreground">{selectedUser.email}</span>
                                                </span>
                                            ) : (
                                                <span className="text-ad-muted-foreground">Chọn một người dùng</span>
                                            )}
                                            <ChevronDown className="size-4 shrink-0 text-ad-muted-foreground" />
                                        </button>

                                        {isUserDropdownOpen && (
                                            <div className="absolute top-full left-0 z-50 mt-2 w-full overflow-hidden rounded-lg bg-ad-popover text-ad-popover-foreground shadow-md ring-1 ring-ad-foreground/10">
                                                <div className="border-b p-2">
                                                    <div className="relative">
                                                        <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-ad-muted-foreground" />
                                                        <Input
                                                            type="text"
                                                            autoFocus
                                                            value={userSearch}
                                                            onChange={(e) => setUserSearch(e.target.value)}
                                                            placeholder="Tìm theo tên hoặc email"
                                                            className="pl-8"
                                                        />
                                                    </div>
                                                </div>
                                                <div className="page-content-scroll max-h-[300px] overflow-y-auto p-1">
                                                    {isFetchingUsers ? (
                                                        <div className="flex items-center justify-center gap-2 py-8 text-sm text-ad-muted-foreground">
                                                            <Loader2 className="size-4 animate-spin" />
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
                                                                    'flex cursor-pointer items-center justify-between gap-3 rounded-md px-2 py-1.5',
                                                                    selectedUser?.id === user.id ? 'bg-ad-accent' : 'hover:bg-ad-accent/60'
                                                                )}
                                                            >
                                                                <div className="flex min-w-0 items-center gap-3">
                                                                    {avatar(user, 'size-7')}
                                                                    <div className="flex min-w-0 flex-col">
                                                                        <span className="truncate text-sm">{user.name || 'Người dùng'}</span>
                                                                        <span className="truncate text-xs text-ad-muted-foreground">{user.email}</span>
                                                                    </div>
                                                                </div>
                                                                {selectedUser?.id === user.id && <Check className="size-4 shrink-0" />}
                                                            </div>
                                                        ))
                                                    ) : (
                                                        <p className="py-8 text-center text-sm text-ad-muted-foreground">Không tìm thấy người dùng</p>
                                                    )}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </Field>
                            )}
                        </FieldGroup>
                    </CardContent>

                    <div className="border-t" />

                    <CardHeader>
                        <CardTitle>Nội dung</CardTitle>
                        <CardDescription>Tiêu đề và nội dung hiện trong chuông thông báo của người dùng.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <FieldGroup>
                            <Field>
                                <FieldLabel>Loại thông báo</FieldLabel>
                                <Select
                                    items={NOTIFICATION_TYPES}
                                    value={formData.type}
                                    onValueChange={(value) => value && setFormData({ ...formData, type: value as string })}
                                >
                                    <SelectTrigger className="w-full sm:w-64">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {NOTIFICATION_TYPES.map((type) => (
                                            <SelectItem key={type.value} value={type.value}>
                                                {type.label}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </Field>

                            <Field>
                                <FieldLabel htmlFor="notif-title">Tiêu đề</FieldLabel>
                                <Input
                                    id="notif-title"
                                    type="text"
                                    value={formData.title}
                                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                                    placeholder="Tiêu đề thông báo"
                                />
                            </Field>

                            <Field>
                                <FieldLabel htmlFor="notif-message">Nội dung</FieldLabel>
                                <Textarea
                                    id="notif-message"
                                    value={formData.message}
                                    onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                                    placeholder="Nội dung chi tiết"
                                    rows={4}
                                    className="min-h-24 resize-none"
                                />
                            </Field>

                            <Field>
                                <FieldLabel htmlFor="notif-link">Đường dẫn khi bấm (tuỳ chọn)</FieldLabel>
                                <Input
                                    id="notif-link"
                                    type="text"
                                    value={formData.linkUrl}
                                    onChange={(e) => setFormData({ ...formData, linkUrl: e.target.value })}
                                    placeholder="/movies/ten-phim hoặc https://"
                                    className="font-admin-mono"
                                />
                                <FieldDescription>Người dùng bấm vào thông báo sẽ được dẫn tới trang này.</FieldDescription>
                            </Field>

                            <Field>
                                <FieldLabel htmlFor="notif-icon">Ảnh thông báo (tuỳ chọn)</FieldLabel>
                                <div className="flex gap-2">
                                    <div className="relative flex-1">
                                        <Input
                                            id="notif-icon"
                                            type="text"
                                            value={formData.iconUrl}
                                            onChange={(e) => setFormData({ ...formData, iconUrl: e.target.value })}
                                            placeholder="Dán đường dẫn ảnh hoặc tải ảnh lên"
                                            className="pr-9"
                                        />
                                        {formData.iconUrl && (
                                            <button
                                                type="button"
                                                onClick={() => setFormData({ ...formData, iconUrl: '' })}
                                                aria-label="Xoá ảnh"
                                                className="absolute top-1/2 right-2.5 -translate-y-1/2 text-ad-muted-foreground transition-colors hover:text-ad-foreground"
                                            >
                                                <X className="size-4" />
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
                                    <Button
                                        type="button"
                                        variant="outline"
                                        disabled={isUploading}
                                        onClick={() => fileInputRef.current?.click()}
                                    >
                                        {isUploading ? <Loader2 className="animate-spin" /> : <Upload />}
                                        Tải ảnh lên
                                    </Button>
                                </div>
                                {formData.iconUrl && (
                                    <div className="flex w-fit max-w-full items-center gap-3 rounded-lg bg-ad-muted/50 p-3 ring-1 ring-ad-foreground/10">
                                        <div className="size-12 shrink-0 overflow-hidden rounded-md border bg-ad-card">
                                            <img src={formData.iconUrl} alt="Xem trước" className="h-full w-full object-cover" />
                                        </div>
                                        <div className="min-w-0 text-xs">
                                            <p className="text-ad-foreground">Xem trước</p>
                                            <p className="max-w-xs truncate font-admin-mono text-ad-muted-foreground">{formData.iconUrl}</p>
                                        </div>
                                    </div>
                                )}
                                <FieldDescription>Ảnh hiện ở vị trí icon của thông báo.</FieldDescription>
                            </Field>
                        </FieldGroup>
                    </CardContent>

                    <CardFooter className="justify-end border-t">
                        <Button type="submit" disabled={isLoading}>
                            {isLoading ? <Loader2 className="animate-spin" /> : <Send />}
                            {isLoading ? 'Đang gửi' : 'Gửi thông báo'}
                        </Button>
                    </CardFooter>
                </Card>
            </form>
        </div>
    );
}
