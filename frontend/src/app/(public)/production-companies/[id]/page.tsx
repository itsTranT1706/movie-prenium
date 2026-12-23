import { serverApi } from '@/shared/lib/api/server';
import CompanyDetailClient from './company-detail-client';
import { notFound } from 'next/navigation';

// Rendered per request, for PRO/ADMIN sessions only. The movie data itself is still cached (see serverFetch).
export const dynamic = 'force-dynamic';

export default async function ProductionCompanyDetailPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    const company = await serverApi.getMoviesByProductionCompany(id);

    if (!company) {
        notFound();
    }

    return <CompanyDetailClient initialCompany={company} />;
}
