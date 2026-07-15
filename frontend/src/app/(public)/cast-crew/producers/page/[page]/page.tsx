import { serverApi } from '@/shared/lib/api/server';
import { ProducerTab } from '../../../components/producer-tab';
import { notFound } from 'next/navigation';

// export const revalidate = 86400; // 24 hours
// Removed to prevent Next.js from statically generating a 404 for empty params.
export default async function ProducersPage({ params, searchParams }: any) {
    const { page: pageStr } = await params;
    const resolvedSearchParams = await searchParams;
    
    const page = parseInt(pageStr);
    if (isNaN(page) || page < 1) notFound();
    
    const search = resolvedSearchParams?.search || '';

    const { data: companies, pagination } = await serverApi.getProductionCompaniesList(page, 24, search);

    return (
        <ProducerTab 
            initialCompanies={companies} 
            currentPage={page} 
            totalPages={pagination?.totalPages || 1}
            initialSearch={search}
        />
    );
}
