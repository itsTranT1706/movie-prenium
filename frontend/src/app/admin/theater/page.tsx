'use client';

import React from 'react';
import { CuratedMovieManagementClient } from '@/features/admin/curated/components/curated-movie-management-client';

export default function TheaterAdminPage() {
    return (
        <div className="container mx-auto py-8">
            <CuratedMovieManagementClient 
                listKey="THEATER" 
                title="Quản lý Phim Rạp" 
            />
        </div>
    );
}
