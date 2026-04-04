'use client';

import React, { useRef, useState } from 'react';
import Image from 'next/image';
import { User, Movie } from '@/types';
import { Camera, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { apiClient } from '@/shared/lib/api/client';
import { useAuth } from '@/features/auth';

/**
 * ProfileHeroSection Component - Premium Netflix Design
 * Features a subtle gradient background and prominent user info
 */

export interface ViewingStats {
  moviesWatched: number;
  totalHours: number;
  favoriteGenres: string[];
}

export interface ProfileHeroSectionProps {
  user: User;
  stats: ViewingStats;
  recentMovies: Movie[];
}

export const ProfileHeroSection: React.FC<ProfileHeroSectionProps> = ({
  user,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  const { refreshUser } = useAuth();

  const handleAvatarClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Validate file
    if (!file.type.startsWith('image/')) {
        toast.error('Vui lòng chọn tệp hình ảnh');
        return;
    }
    if (file.size > 5 * 1024 * 1024) {
        toast.error('Ảnh quá lớn (tối đa 5MB)');
        return;
    }

    try {
        setIsUploading(true);
        // 1. Upload to backend proxy -> freeimage.host
        const uploadResult = await apiClient.uploadImage(file);
        
        if (uploadResult.success && uploadResult.data?.url) {
            const newAvatarUrl = uploadResult.data.url;
            
            // 2. Update user profile with new URL
            await apiClient.updateProfile(user.id, {
                avatar: newAvatarUrl
            });
            
            toast.success('Cập nhật ảnh đại diện thành công');
            
            // 3. Refresh Auth context to update everywhere
            await refreshUser();
        } else {
            throw new Error('Upload failed');
        }
    } catch (error) {
        console.error('Avatar upload error:', error);
        toast.error('Không thể tải ảnh lên. Vui lòng thử lại sau.');
    } finally {
        setIsUploading(false);
        if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div className="relative w-full bg-[#141414] overflow-hidden">
      {/* Hidden File Input */}
      <input 
        type="file" 
        ref={fileInputRef} 
        onChange={handleFileChange} 
        accept="image/*" 
        className="hidden" 
      />

      {/* Ambient background glow */}
      <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-b from-black/60 to-[#0a0a0a] z-10" />
      <div className="absolute -top-1/2 left-1/2 -translate-x-1/2 w-3/4 h-[200%] bg-white/5 blur-[100px] rounded-full pointer-events-none" />

      <div className="container mx-auto px-4 md:px-8 pt-28 pb-10 relative z-20">
        <div className="flex flex-col md:flex-row items-center md:items-end gap-6 md:gap-8">
          {/* Avatar with Ring */}
          <div className="relative group cursor-pointer" onClick={handleAvatarClick}>
            <div className="absolute -inset-0.5 bg-gradient-to-br from-white/20 to-white/5 rounded-lg blur opacity-50 group-hover:opacity-100 transition duration-1000 group-hover:duration-200"></div>
            <div className="relative w-28 h-28 md:w-36 md:h-36 rounded-lg overflow-hidden bg-[#1a1a1a] ring-4 ring-[#0a0a0a] shadow-2xl">
              <Image
                src={user.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.id}`}
                alt={user.name || 'User'}
                fill
                className={`object-cover transition-all duration-500 ${isUploading ? 'scale-110 blur-sm opacity-50' : 'group-hover:scale-110'}`}
                unoptimized
                key={user.avatar || 'default-avatar'}
              />
              
              {/* Upload Overlay */}
              <div className="absolute inset-0 bg-black/40 flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                {isUploading ? (
                    <Loader2 className="w-8 h-8 text-white animate-spin" />
                ) : (
                    <>
                        <Camera className="w-8 h-8 text-white mb-1" />
                        <span className="text-[10px] text-white font-medium uppercase tracking-wider">Đổi ảnh</span>
                    </>
                )}
              </div>
            </div>
          </div>

          {/* User Info */}
          <div className="text-center md:text-left flex-1 min-w-0 pb-2">
            <h1 className="text-3xl md:text-4xl font-bold text-white mb-2 tracking-tight">
              {user.name || user.email}
            </h1>
            <p className="text-gray-400 text-lg font-medium">
              Thành viên
            </p>
            <div className="mt-4 flex items-center justify-center md:justify-start gap-3">
              <div className="px-3 py-1 rounded bg-white/10 text-xs font-semibold text-white tracking-wider uppercase border border-white/5">
                Premium Member
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
