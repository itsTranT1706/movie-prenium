import React from 'react';
import { cookies } from 'next/headers';
import { serverApi } from '@/shared/lib/api/server';
import DynamicCuratedSections from '@/features/home/components/dynamic-curated-sections';
import DecoyBlogShell from '@/blog/components/decoy-blog-shell';
import nextDynamic from 'next/dynamic';
import { SplashIntro } from '@/features/home';

const MovieHomeClient = nextDynamic(
  () => import('@/features/home/components/movie-home-client'),
  { ssr: true }
);

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const cookieStore = await cookies();
  const isPremium = cookieStore.get('is_premium')?.value === 'true';

  if (isPremium) {
    try {
      const topBanners = await serverApi.getTopBanners();
      return (
        <SplashIntro>
          <MovieHomeClient topBanners={topBanners}>
            <DynamicCuratedSections />
          </MovieHomeClient>
        </SplashIntro>
      );
    } catch (error) {
      console.error('[Home Server] Failed to load top banners:', error);
      return (
        <SplashIntro>
          <MovieHomeClient topBanners={[]}>
            <DynamicCuratedSections />
          </MovieHomeClient>
        </SplashIntro>
      );
    }
  }

  // Decoy Blog Mode (SSR)
  let categories: any[] = [];
  let sections: any[] = [];
  try {
    const catResult = await serverApi.request<any[]>('/reviews/categories');
    if (catResult.success && catResult.data && catResult.data.length > 0) {
      categories = catResult.data;
      const defaultCat = catResult.data.find((c: any) => c.slug === 'review-phim') || catResult.data[0];
      if (defaultCat) {
        const sectionsResult = await serverApi.request<any[]>(`/reviews/category/${defaultCat.slug}/sections`);
        if (sectionsResult.success && sectionsResult.data) {
          sections = sectionsResult.data;
        }
      }
    }
  } catch (error) {
    console.error('[BlogHome Server] Failed to fetch blog data:', error);
  }

  return (
    <DecoyBlogShell categories={categories} initialSections={sections} />
  );
}
