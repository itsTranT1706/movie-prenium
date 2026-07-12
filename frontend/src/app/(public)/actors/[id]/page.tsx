import { serverApi } from '@/shared/lib/api/server';
import ActorDetailPage from '@/features/actors/components/actor-detail';
import { notFound } from 'next/navigation';

export const revalidate = 86400;

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    const profile = await serverApi.getActorProfile(id);

    if (!profile) {
        notFound();
    }

    return <ActorDetailPage initialProfile={profile} />;
}
