import { serverApi } from '@/shared/lib/api/server';
import ActorDetailPage from '@/features/actors/components/actor-detail';
import { notFound } from 'next/navigation';

// Rendered per request, for PRO/ADMIN sessions only. The movie data itself is still cached (see serverFetch).
export const dynamic = 'force-dynamic';

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    const profile = await serverApi.getActorProfile(id);

    if (!profile) {
        notFound();
    }

    return <ActorDetailPage initialProfile={profile} />;
}
