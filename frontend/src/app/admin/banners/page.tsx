'use client';

import React from 'react';
import { BannerManagementClient } from '@/features/admin/banners/components/banner-management-client';

export default function AdminBannersPage() {
    return (
        <div className="space-y-8">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-black tracking-tight text-white mb-2">Quản lý Top Banner</h1>
                    <p className="text-zinc-500 text-sm font-medium">Tùy chỉnh danh sách phim nổi bật hiển thị trên đầu trang chủ.</p>
                </div>
            </div>

            <BannerManagementClient />
        </div>
    );
}
