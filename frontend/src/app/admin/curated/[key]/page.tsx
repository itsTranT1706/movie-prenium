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
            <div className="flex items-center gap-2 text-zinc-500 hover:text-white transition-colors">
                <ChevronLeft className="w-4 h-4" />
                <Link href="/admin/curated" className="text-sm font-medium">Quay lại danh sách</Link>
            </div>
            
            <CuratedMovieManagementClient 
                listKey={key} 
                title={title} 
            />
        </div>
    );
}
