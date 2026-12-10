'use client';

import { useParams, useSearchParams } from 'next/navigation';
import { CuratedMovieManagementClient } from '@/features/admin/curated/components/curated-movie-management-client';
import Link from 'next/link';
import { ChevronLeft } from 'lucide-react';

export default function CuratedMoviesPage() {
    const params = useParams();
    const searchParams = useSearchParams();
    const key = params.key as string;
    const title = searchParams.get('title') || key;

    return (
        <div className="space-y-6">
            <Link
                href="/admin/curated"
                className="inline-flex items-center gap-1 h-8 -ml-1 px-1 rounded-md text-sm text-admin-muted hover:text-admin-text transition-colors duration-150 ease-admin"
            >
                <ChevronLeft className="w-4 h-4" strokeWidth={1.5} />
                <span>Bố cục trang chủ</span>
            </Link>
            
            <CuratedMovieManagementClient 
                listKey={key} 
                title={title} 
            />
        </div>
    );
}
