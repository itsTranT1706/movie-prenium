'use client';

import React, { useRef, useState } from 'react';
import Image from 'next/image';
import { User } from '@/types';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/shared/components/ui/dialog';
import { Button } from '@/shared/components/ui/button';
import {
  Camera,
  Loader2,
  Calendar,
  ShieldCheck,
  User as UserIcon,
  Mars,
  Venus,
  CircleDot,
  LogOut,
  Award,
  Medal,
  Trophy,
  Star
} from 'lucide-react';
import { toast } from 'sonner';
import { apiClient } from '@/shared/lib/api/client';
import { useAuth } from '@/features/auth';

interface ProfileSidebarProps {
  user: User;
  onLogout: () => void;
}

/**
 * Profile Sidebar - Discord/Premium Identity Card Style
 */
export const ProfileSidebar: React.FC<ProfileSidebarProps> = ({
  user,
  onLogout,
}) => {
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const backdropInputRef = useRef<HTMLInputElement>(null);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [isUploadingBackdrop, setIsUploadingBackdrop] = useState(false);
  const { refreshUser } = useAuth();

  const handleAvatarClick = () => {
    avatarInputRef.current?.click();
  };

  const handleBackdropClick = () => {
    backdropInputRef.current?.click();
  };

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>, type: 'avatar' | 'backdrop') => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Basic validation
    if (!file.type.startsWith('image/')) {
      toast.error('Vui lòng chọn tệp hình ảnh');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error('Kích thước ảnh tối đa là 5MB');
      return;
    }

    try {
      if (type === 'avatar') setIsUploadingAvatar(true);
      else setIsUploadingBackdrop(true);

      // We use the direct upload endpoint
      const response = await apiClient.uploadImage(file);
      
      if (response?.url || response?.data?.url) {
        const imageUrl = response.url || response.data.url;
        // Update user profile with new image URL
        const updateData = type === 'avatar' 
          ? { avatar: imageUrl } 
          : { backdrop: imageUrl };

        await apiClient.updateProfile(user.id, updateData);
        await refreshUser();
        toast.success(`Đã cập nhật ${type === 'avatar' ? 'ảnh đại diện' : 'ảnh bìa'} thành công`);
      } else {
        throw new Error(response.error || 'Upload failed');
      }
    } catch (error) {
      console.error(`Error uploading ${type}:`, error);
      toast.error(`Không thể cập nhật ${type === 'avatar' ? 'ảnh đại diện' : 'ảnh bìa'}`);
    } finally {
      if (type === 'avatar') setIsUploadingAvatar(false);
      else setIsUploadingBackdrop(false);

      if (avatarInputRef.current) avatarInputRef.current.value = '';
      if (backdropInputRef.current) backdropInputRef.current.value = '';
    }
  };

  return (
    <>
      <aside 
        className="w-full"
        style={{
          maskImage: 'linear-gradient(to bottom, rgba(0,0,0,1) 95%, rgba(0,0,0,0) 100%)',
          WebkitMaskImage: 'linear-gradient(to bottom, rgba(0,0,0,1) 95%, rgba(0,0,0,0) 100%)',
        }}
      >
        <input
          type="file"
          ref={avatarInputRef}
          onChange={(e) => handleFileChange(e, 'avatar')}
          accept="image/*"
          className="hidden"
        />
        <input
          type="file"
          ref={backdropInputRef}
          onChange={(e) => handleFileChange(e, 'backdrop')}
          accept="image/*"
          className="hidden"
        />

        {/* Profile Card Identity - Border will be masked by parent */}
        <div className="bg-[#111111] rounded-2xl overflow-hidden border border-white/10 shadow-2xl">
          {/* Cover Photo Header */}
          <div className="relative h-32 w-full group overflow-hidden rounded-t-2xl">
            <div 
              className="absolute inset-0 cursor-pointer"
              onClick={handleBackdropClick}
            >
              {user.backdrop ? (
                <Image
                  key={user.backdrop}
                  src={user.backdrop}
                  alt="Backdrop"
                  fill
                  className={`object-cover transition-all duration-700 ${isUploadingBackdrop ? 'blur-md' : ''}`}
                  unoptimized
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-indigo-500/20 via-purple-500/20 to-pink-500/20" />
              )}
              <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                <Camera className="w-6 h-6 text-white/70" />
              </div>
            </div>
            
            {/* Progress Indicator for Backdrop */}
            {isUploadingBackdrop && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/40 backdrop-blur-sm z-0 rounded-t-2xl">
                <Loader2 className="w-8 h-8 text-white animate-spin" />
              </div>
            )}
          </div>

          {/* Profile Content */}
          <div className="px-5 pb-10 -mt-10 relative z-10 space-y-6">
            {/* Avatar and Badges Section */}
            <div className="flex items-end justify-between mb-4">
              {/* Double-layered Avatar with Status */}
              <div 
                className="relative group/avatar cursor-pointer"
                onClick={handleAvatarClick}
              >
                {/* Outer Glow/Border Layer */}
                <div className="absolute -inset-1.5 bg-gradient-to-tr from-white/20 to-white/5 rounded-full blur-sm opacity-50 group-hover/avatar:opacity-100 transition-opacity" />
                
                {/* Main Avatar Container */}
                <div className="relative w-24 h-24 rounded-full border-4 border-[#111111] overflow-hidden bg-[#111111]">
                   {user.avatar ? (
                      <Image
                        key={user.avatar}
                        src={user.avatar}
                        alt={user.name || 'User'}
                        fill
                        className={`object-cover transition-transform duration-500 ${isUploadingAvatar ? 'blur-sm' : ''}`}
                        unoptimized
                      />
                   ) : (
                      <div className="w-full h-full bg-[#1e1f22] flex items-center justify-center">
                         <UserIcon className="w-10 h-10 text-zinc-600" />
                      </div>
                   )}

                   {/* Uploading Overlay */}
                   {isUploadingAvatar && (
                      <div className="absolute inset-0 flex items-center justify-center bg-black/40 backdrop-blur-sm rounded-full">
                         <Loader2 className="w-6 h-6 text-white animate-spin" />
                      </div>
                   )}

                   {/* Hover Overlay */}
                   <div className="absolute inset-0 bg-black/40 opacity-0 group-hover/avatar:opacity-100 transition-opacity flex items-center justify-center rounded-full">
                      <Camera className="w-5 h-5 text-white/70" />
                   </div>
                </div>

                {/* Verified Badge / Status Layer */}
                <div className="absolute -bottom-1 -right-1 w-6 h-6 bg-[#111111] rounded-full flex items-center justify-center shadow-lg border-2 border-[#111111]">
                   <div className="w-4 h-4 bg-green-500 rounded-full flex items-center justify-center">
                      <ShieldCheck className="w-2.5 h-2.5 text-white" />
                   </div>
                </div>
              </div>
            </div>

            {/* User Details Section */}
            <div className="space-y-4">
              <div className="space-y-1">
                <h2 className="text-3xl font-bold text-white tracking-tight">
                  {user.name || 'Người dùng'}
                </h2>
                <div className="text-zinc-400 text-sm font-medium">
                   {user.email}
                </div>
              </div>

              {/* Custom Status / Bio */}
              <div className="text-sm text-zinc-300 italic">
                 {user.bio || 'Chưa có mô tả bản thân...'}
              </div>

              {/* Honorary Badges Section */}
              <div className="pt-4 space-y-3">
                <div className="text-[10px] uppercase tracking-widest font-black text-zinc-500">Huy hiệu danh dự</div>
                <div className="flex flex-wrap gap-2">
                   <div className="group/badge relative p-2 rounded-xl bg-white/5 border border-white/5 hover:border-yellow-500/30 hover:bg-yellow-500/5 transition-all cursor-help">
                      <Award className="w-5 h-5 text-yellow-500" />
                      <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2 py-1 bg-zinc-900 text-[10px] text-white rounded opacity-0 group-hover/badge:opacity-100 transition-opacity whitespace-nowrap pointer-events-none border border-white/10 shadow-xl">Mọt phim chính hiệu</div>
                   </div>
                   <div className="group/badge relative p-2 rounded-xl bg-white/5 border border-white/5 hover:border-blue-500/30 hover:bg-blue-500/5 transition-all cursor-help">
                      <Medal className="w-5 h-5 text-blue-500" />
                      <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2 py-1 bg-zinc-900 text-[10px] text-white rounded opacity-0 group-hover/badge:opacity-100 transition-opacity whitespace-nowrap pointer-events-none border border-white/10 shadow-xl">Thành viên tích cực</div>
                   </div>
                   <div className="group/badge relative p-2 rounded-xl bg-white/5 border border-white/5 hover:border-purple-500/30 hover:bg-purple-500/5 transition-all cursor-help">
                      <Trophy className="w-5 h-5 text-purple-500" />
                      <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2 py-1 bg-zinc-900 text-[10px] text-white rounded opacity-0 group-hover/badge:opacity-100 transition-opacity whitespace-nowrap pointer-events-none border border-white/10 shadow-xl">Sứ giả điện ảnh</div>
                   </div>
                   <div className="group/badge relative p-2 rounded-xl bg-white/5 border border-white/5 hover:border-green-500/30 hover:bg-green-500/5 transition-all cursor-help">
                      <Star className="w-5 h-5 text-green-500" />
                      <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2 py-1 bg-zinc-900 text-[10px] text-white rounded opacity-0 group-hover/badge:opacity-100 transition-opacity whitespace-nowrap pointer-events-none border border-white/10 shadow-xl">Reviewer tiềm năng</div>
                   </div>
                </div>
              </div>

              {/* Info Badges */}
              <div className="space-y-2 pt-2">
                 {/* Member Since Badge */}
                 <div className="flex items-center gap-3 text-zinc-400">
                    <Calendar className="w-5 h-5 text-zinc-500 shrink-0" />
                    <div>
                      <div className="text-[10px] uppercase tracking-wider font-bold text-zinc-500 leading-none mb-1">Thành viên từ</div>
                      <div className="text-xs font-medium text-zinc-300">
                         {user.createdAt ? new Date(user.createdAt).toLocaleDateString('vi-VN', {
                            month: 'long',
                            year: 'numeric'
                         }) : 'N/A'}
                      </div>
                    </div>
                 </div>

                 {/* Gender Badge */}
                 <div className="flex items-center gap-3 text-zinc-400">
                    {user.gender === 'male' ? (
                       <Mars className="w-5 h-5 text-blue-400 shrink-0" />
                    ) : user.gender === 'female' ? (
                       <Venus className="w-5 h-5 text-pink-400 shrink-0" />
                    ) : (
                       <CircleDot className="w-5 h-5 text-zinc-500 shrink-0" />
                    )}
                    <div>
                      <div className="text-[10px] uppercase tracking-wider font-bold text-zinc-500 leading-none mb-1">Giới tính</div>
                      <div className="text-xs font-medium text-zinc-300">
                         {user.gender === 'male' ? 'Nam' : user.gender === 'female' ? 'Nữ' : user.gender === 'other' ? 'Khác' : 'Bí mật'}
                      </div>
                    </div>
                 </div>
              </div>

              {/* Logout button mimicking a danger action */}
              <div className="pt-2 border-t border-white/5 mt-4">
                <button
                  onClick={() => setShowLogoutConfirm(true)}
                  className="w-full text-left px-3 py-2 -mx-3 hover:bg-red-500/10 hover:text-red-500 text-zinc-400 text-sm font-medium rounded transition-colors"
                >
                  Đăng xuất
                </button>
              </div>
            </div>
          </div>
        </div>
      </aside>

      {/* Premium Logout Confirmation Dialog using shared components */}
      <Dialog open={showLogoutConfirm} onOpenChange={setShowLogoutConfirm}>
        <DialogContent className="max-w-md p-8" hideCloseButton>
          <DialogHeader className="text-left mb-10">
            <DialogTitle className="mb-3 text-2xl font-bold">Đăng xuất</DialogTitle>
            <DialogDescription>
              Bạn có chắc chắn muốn đăng xuất khỏi tài khoản không? Trải nghiệm xem phim của bạn sẽ bị gián đoạn.
            </DialogDescription>
          </DialogHeader>

          <div className="flex items-center justify-end gap-4">
            <Button
              variant="ghost"
              rounded="none"
              onClick={() => setShowLogoutConfirm(false)}
              className="text-white/40 hover:text-white px-6 h-12 font-bold transition-all"
            >
              Hủy
            </Button>
            <Button
              variant="default"
              rounded="none"
              onClick={() => {
                setShowLogoutConfirm(false);
                onLogout();
              }}
              className="px-10 h-12 bg-white text-black font-black rounded-none hover:bg-zinc-200 transition-all flex items-center gap-2"
            >
              <LogOut className="w-4 h-4" />
              Đăng xuất
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};
