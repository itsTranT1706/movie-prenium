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
    url: "https://phephim-vn.vercel.app/", // Đổi thành domain thật khi lên production
    siteName: "PhePhim",
    images: [
      {
        url: "/og-image.png", // Đường dẫn tới file ảnh trong folder public/
        width: 1200,
        height: 630, // Kích thước tỷ lệ vàng cho thẻ share
        alt: "Giao diện trang chủ PhePhim",
      },
    ],
    locale: "vi_VN",
    type: "website",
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
              {/* Header - hidden on watch-together routes */}
              <ConditionalRender hiddenPrefixes={['/watch-together/']}>
                <Header />
                <MobileTopNav />
              </ConditionalRender>

              {/* Main Content - padding for mobile navs */}
              <main className="min-h-screen pt-12 lg:pt-0 pb-16 lg:pb-0">
                {children}
              </main>

              {/* Footer */}
              <ConditionalRender hiddenRoutes={['/login', '/register']} hiddenPrefixes={['/watch-together/']}>
                <Footer />
              </ConditionalRender>

              {/* Mobile Bottom Navigation */}
              <ConditionalRender hiddenRoutes={['/login', '/register']} hiddenPrefixes={['/watch-together/']}>
                <BottomNav />
              </ConditionalRender>

              {/* Scroll to Top Button */}
              <ScrollToTop />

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
