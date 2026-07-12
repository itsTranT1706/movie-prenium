import { serverApi } from '@/shared/lib/api/server';
import CompanyDetailClient from './company-detail-client';
import { notFound } from 'next/navigation';

export const revalidate = 86400;

export default async function ProductionCompanyDetailPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    const company = await serverApi.getMoviesByProductionCompany(id);

    if (!company) {
        notFound();
    }

    return <CompanyDetailClient initialCompany={company} />;
}
