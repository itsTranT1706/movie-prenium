import type { Metadata, Viewport } from "next";
import { Bebas_Neue, Archivo } from "next/font/google";
import "./globals.css";
import { cookies } from "next/headers";
import { AuthProviderWrapper } from "@/features/auth";
import { LoadingProvider } from "@/shared/contexts";
import { NavigationLoadingProvider, QueryProvider } from "@/shared/components/providers";
import { Toaster } from "sonner";
import ConditionalRender from "@/shared/components/layout/conditional-render";
import MainLayoutWrapper from "@/shared/components/layout/main-layout-wrapper";
import PremiumGuard from "@/shared/components/layout/premium-guard";
import dynamicImport from 'next/dynamic';

const Header = dynamicImport(
  () => import("@/shared/components/layout").then((mod) => mod.Header)
);

const Footer = dynamicImport(
  () => import("@/shared/components/layout").then((mod) => mod.Footer)
);

const MobileHeader = dynamicImport(
  () => import("@/features/mobile").then((mod) => mod.MobileHeader)
);

const MobileBottomNav = dynamicImport(
  () => import("@/features/mobile").then((mod) => mod.MobileBottomNav)
);

const ScrollToTop = dynamicImport(
  () => import("@/shared/components/ui").then((mod) => mod.ScrollToTop)
);

export const dynamic = 'force-dynamic';

// Cinematic font for movie titles
const bebasNeue = Bebas_Neue({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-bebas",
  display: "swap",
});

const archivoBlack = Archivo({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-archivo",
  display: "swap",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: "#e50914",
};

export const metadata: Metadata = {
  metadataBase: new URL('https://phephim-vn.vercel.app'),
  title: "PhePhim - Premium Movie Streaming",
  description: "Discover, stream, and enjoy your favorite movies and series in HD & 4K",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "PhePhim",
  },
  openGraph: {
    title: "PhePhim - Premium Movie Streaming",
    description: "Xem phim MIỄN PHÍ tốc độ cao, cập nhật liên tục bom tấn & phim bộ hay nhất",
    url: "https://phephim-vn.vercel.app/",
    siteName: "PhePhim",
    images: [
      {
        url: "https://phephim-vn.vercel.app/share-preview.png?v=1",
        width: 1200,
        height: 630,
        alt: "Giao diện trang chủ PhePhim",
      },
    ],
    locale: "vi_VN",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "PhePhim - Premium Movie Streaming",
    description: "Xem phim MIỄN PHÍ tốc độ cao, cập nhật liên tục bom tấn & phim bộ hay nhất",
    images: ["https://phephim-vn.vercel.app/share-preview.png?v=1"],
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const cookieStore = await cookies();
  const isPremium = cookieStore.get('is_premium')?.value === 'true';

  return (
    <html lang="en" className={`dark ${bebasNeue.variable} ${archivoBlack.variable} overflow-x-hidden w-full`}>
      <body className="min-h-screen bg-black text-white font-sans antialiased overflow-x-hidden w-full">
        <LoadingProvider>
          <NavigationLoadingProvider>
            <QueryProvider>
              <AuthProviderWrapper initialIsPremium={isPremium}>
                <PremiumGuard>
                  {/* Header - hidden on watch-together and admin routes */}
                  <ConditionalRender hiddenPrefixes={['/watch-together/', '/admin/']}>
                    <Header />
                    <MobileHeader />
                  </ConditionalRender>

                  {/* Main Content - conditional padding for user/admin routes */}
                  <MainLayoutWrapper>
                    {children}
                  </MainLayoutWrapper>

                  {/* Footer */}
                  <ConditionalRender hiddenRoutes={['/login', '/register']} hiddenPrefixes={['/watch-together/', '/admin/', '/reviews']}>
                    <Footer />
                  </ConditionalRender>

                  {/* Mobile Bottom Navigation */}
                  <ConditionalRender hiddenRoutes={['/login', '/register']} hiddenPrefixes={['/watch-together/', '/admin/']}>
                    <MobileBottomNav />
                  </ConditionalRender>

                  {/* Scroll to Top Button */}
                  <ConditionalRender hiddenPrefixes={['/watch-together/', '/admin/']}>
                    <ScrollToTop />
                  </ConditionalRender>
                </PremiumGuard>

              {/* Toast Notifications */}
              <Toaster
                position="bottom-right"
                theme="dark"
                closeButton
                visibleToasts={6}
                toastOptions={{
                  className: 'cinematic-toast',
                  classNames: {
                    success: 'cinematic-toast-success',
                    error: 'cinematic-toast-error',
                    info: 'cinematic-toast-info',
                    warning: 'cinematic-toast-info',
                  },
                }}
              />
            </AuthProviderWrapper>
          </QueryProvider>
        </NavigationLoadingProvider>
      </LoadingProvider>
      </body>
    </html>
  );
}
