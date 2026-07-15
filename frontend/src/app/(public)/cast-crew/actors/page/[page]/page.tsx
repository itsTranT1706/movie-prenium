import { serverApi } from '@/shared/lib/api/server';
import { ActorTab } from '../../../components/actor-tab';
import { notFound } from 'next/navigation';

// export const revalidate = 86400; // 24 hours
// Remove revalidate, Next.js tries to statically generate it with empty params causing 404.
export default async function ActorsPage({ params, searchParams }: any) {
    const { page: pageStr } = await params;
    const resolvedSearchParams = await searchParams;
    
    console.log("[ActorsPage] PARAMS:", await params, "pageStr:", pageStr);

    const page = parseInt(pageStr);
    if (isNaN(page) || page < 1) {
        console.log("[ActorsPage] NaN or < 1 -> 404");
        notFound();
    }
    
    const search = resolvedSearchParams?.search || '';

    const { data: actors, pagination } = await serverApi.getActorsList(page, 24, search);

    return (
        <ActorTab 
            initialActors={actors} 
            currentPage={page} 
            totalPages={pagination?.totalPages || 1}
            initialSearch={search}
        />
    );
}
