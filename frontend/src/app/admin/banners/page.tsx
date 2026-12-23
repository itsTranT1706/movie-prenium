'use client';

import React from 'react';
import { BannerManagementClient } from '@/features/admin/banners/components/banner-management-client';
import { AdminPageHeader } from '@/features/admin/components/admin-ui';

export default function AdminBannersPage() {
    return (
        <div className="space-y-8">
            <AdminPageHeader
                title="Banner chính"
                description="Phim nổi bật hiển thị ở đầu trang chủ. Kéo thả để đổi thứ tự."
            />

            <BannerManagementClient />
        </div>
    );
}
