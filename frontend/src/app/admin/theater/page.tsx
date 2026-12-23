'use client';

import React from 'react';
import { CuratedMovieManagementClient } from '@/features/admin/curated/components/curated-movie-management-client';

export default function TheaterAdminPage() {
    return (
        <div className="space-y-6">
            <CuratedMovieManagementClient 
                listKey="THEATER" 
                title="Phim rạp" 
            />
        </div>
    );
}
