import type { Metadata, Viewport } from "next";
import { Bebas_Neue } from "next/font/google";
import "./globals.css";
import { Header, Footer, BottomNav, MobileTopNav } from "@/shared/components/layout";
import { AuthProviderWrapper } from "@/features/auth";
import { ScrollToTop } from "@/shared/components/ui";
import { LoadingProvider } from "@/shared/contexts";
import { NavigationLoadingProvider } from "@/shared/components/providers";
import { Toaster } from "sonner";
import ConditionalRender from "@/shared/components/layout/conditional-render";
import MainLayoutWrapper from "@/shared/components/layout/main-layout-wrapper";

export const dynamic = 'force-dynamic';

// Cinematic font for movie titles
const bebasNeue = Bebas_Neue({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-bebas",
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

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`dark ${bebasNeue.variable}`}>
      <body className="min-h-screen bg-black text-white font-sans antialiased">
        <LoadingProvider>
          <NavigationLoadingProvider>
              <AuthProviderWrapper>
              {/* Header - hidden on watch-together and admin routes */}
              <ConditionalRender hiddenPrefixes={['/watch-together/', '/admin/']}>
                <Header />
                <MobileTopNav />
              </ConditionalRender>

              {/* Main Content - conditional padding for user/admin routes */}
              <MainLayoutWrapper>
                {children}
              </MainLayoutWrapper>

              {/* Footer */}
              <ConditionalRender hiddenRoutes={['/login', '/register']} hiddenPrefixes={['/watch-together/', '/admin/']}>
                <Footer />
              </ConditionalRender>

              {/* Mobile Bottom Navigation */}
              <ConditionalRender hiddenRoutes={['/login', '/register']} hiddenPrefixes={['/watch-together/', '/admin/']}>
                <BottomNav />
              </ConditionalRender>

              {/* Scroll to Top Button */}
              <ConditionalRender hiddenPrefixes={['/watch-together/', '/admin/']}>
                <ScrollToTop />
              </ConditionalRender>

              {/* Toast Notifications */}
              <Toaster
                position="top-right"
                theme="dark"
                richColors
                closeButton
                toastOptions={{
                  style: {
                    background: 'rgba(23, 23, 23, 0.8)',
                    backdropFilter: 'blur(12px)',
                    border: '1px solid rgba(255, 255, 255, 0.1)',
                  },
                }}
              />
            </AuthProviderWrapper>
          </NavigationLoadingProvider>
        </LoadingProvider>
      </body>
    </html>
  );
}
