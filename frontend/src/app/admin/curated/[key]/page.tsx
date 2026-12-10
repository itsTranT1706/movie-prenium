'use client';

import { useParams, useSearchParams } from 'next/navigation';
import { CuratedMovieManagementClient } from '@/features/admin/curated/components/curated-movie-management-client';
import Link from 'next/link';
import { ChevronLeft } from 'lucide-react';
import { Button } from '@/features/admin/ui/button';

export default function CuratedMoviesPage() {
    const params = useParams();
    const searchParams = useSearchParams();
    const key = params.key as string;
    const title = searchParams.get('title') || key;

    return (
        <div className="space-y-6">
            <Button
                variant="ghost"
                size="sm"
                nativeButton={false}
                render={<Link href="/admin/curated" />}
                className="-ml-2 text-ad-muted-foreground"
            >
                <ChevronLeft />
                Bố cục trang chủ
            </Button>
            
            <CuratedMovieManagementClient 
                listKey={key} 
                title={title} 
            />
        </div>
    );
}
