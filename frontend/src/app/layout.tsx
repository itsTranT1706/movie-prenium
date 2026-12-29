import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import PremiumGuard from "@/shared/components/layout/premium-guard";
import { AuthProviderWrapper } from "@/features/auth";
import { LoadingProvider } from "@/shared/contexts";
import { NavigationLoadingProvider, QueryProvider } from "@/shared/components/providers";
import { Toaster } from "sonner";
import MainLayoutWrapper from "@/shared/components/layout/main-layout-wrapper";
import { SITE_URL } from '@/shared/config/site';

// The one face of the site. Close to Netflix Sans, which only Netflix may use, and it has every Vietnamese letter.
const inter = Inter({
  subsets: ["latin", "vietnamese"],
  variable: "--font-inter",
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
  metadataBase: new URL(SITE_URL),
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
    url: "/",
    siteName: "PhePhim",
    images: [
      {
        url: "/share-preview.webp?v=1",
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
    images: ["/share-preview.webp?v=1"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {

  return (
    <html lang="en" className={`dark ${inter.variable} overflow-x-hidden w-full`}>
      <body className="min-h-screen bg-black text-white font-sans antialiased overflow-x-hidden w-full">
        <LoadingProvider>
          <NavigationLoadingProvider>
            <QueryProvider>
              <AuthProviderWrapper>
                <PremiumGuard>
                  <MainLayoutWrapper>
                    {children}
                  </MainLayoutWrapper>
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
