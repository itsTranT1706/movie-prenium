import React from 'react';
import { cookies } from 'next/headers';
import { serverApi } from '@/shared/lib/api/server';
import DecoyBlogShell from '@/blog/components/decoy-blog-shell';
import DynamicCuratedSections from '@/features/home/components/dynamic-curated-sections';
import { SplashIntro } from '@/features/home/components/splash-intro';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const cookieStore = await cookies();
  const isActivated = cookieStore.get('is_activated')?.value === 'true';

  if (isActivated) {
    try {
      // Server-side dynamic import only evaluated when isActivated is true
      const PremiumHomeLoader = (await import('@/features/home/components/premium-home-loader')).default;
      const topBanners = await serverApi.getTopBanners();
      return (
        <SplashIntro>
          <PremiumHomeLoader topBanners={topBanners}>
            <DynamicCuratedSections />
          </PremiumHomeLoader>
        </SplashIntro>
      );
    } catch (error) {
      console.error('[Home Server] Failed to load top banners:', error);
      try {
        const PremiumHomeLoader = (await import('@/features/home/components/premium-home-loader')).default;
        return (
          <SplashIntro>
            <PremiumHomeLoader topBanners={[]}>
              <DynamicCuratedSections />
            </PremiumHomeLoader>
          </SplashIntro>
        );
      } catch (innerError) {
        console.error('[Home Server] Failed to load PremiumHomeLoader:', innerError);
        return <div className="min-h-screen bg-[#0a0a0a]" />;
      }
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
