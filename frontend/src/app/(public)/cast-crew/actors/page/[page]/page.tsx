import { serverApi } from '@/shared/lib/api/server';
import { ActorTab } from '../../../components/actor-tab';
import { notFound } from 'next/navigation';

export const revalidate = 86400; // 24 hours

export default async function ActorsPage({ params, searchParams }: any) {
    const { page: pageStr } = await params;
    const resolvedSearchParams = await searchParams;
    
    const page = parseInt(pageStr);
    if (isNaN(page) || page < 1) notFound();
    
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
