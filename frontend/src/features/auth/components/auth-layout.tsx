'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import Footer from '@/shared/components/layout/footer';

/** Backdrop, logo, spotlight, form card and footer shared by the login and register pages. */
export function AuthPageShell({ title, children }: { title: string; children: ReactNode }) {
    return (
        <div className="min-h-screen relative overflow-hidden flex flex-col">
            {/* Background Image with Overlay */}
            <div className="absolute inset-0 z-0">
                <div
                    className="absolute inset-0 bg-cover bg-center bg-no-repeat"
                    style={{
                        backgroundImage: 'url(https://i.pinimg.com/1200x/3b/88/8a/3b888ae33caddd009ea0262a6dace304.jpg)',
                    }}
                />
                <div className="absolute inset-0 bg-black/60" />
            </div>

            {/* Brand Logo (Responsive: Centered on mobile, Corner on desktop) */}
            <div className="absolute top-6 left-0 right-0 md:left-12 md:right-auto flex justify-center md:justify-start z-20 px-6">
                <Link href="/">
                    <img 
                        src="/logo-phephim-remake.webp" 
                        alt="PhePhim Logo" 
                        className="h-14 md:h-28 lg:h-36 w-auto object-contain"
                    />
                </Link>
            </div>

            {/* Theater Spotlight Effect */}
            <div className="absolute inset-0 z-[1] pointer-events-none">
                {/* Main spotlight from top */}
                <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full md:w-[800px] h-[800px] bg-gradient-radial from-white/10 via-white/5 to-transparent rounded-full blur-3xl animate-spotlight" />
                
                {/* Side spotlights - hidden on mobile for better performance */}
                <div className="hidden md:block absolute top-1/4 left-1/4 w-[400px] h-[400px] bg-gradient-radial from-red-500/10 via-red-500/5 to-transparent rounded-full blur-2xl animate-spotlight-delay-1" />
                <div className="hidden md:block absolute top-1/3 right-1/4 w-[400px] h-[400px] bg-gradient-radial from-purple-500/10 via-purple-500/5 to-transparent rounded-full blur-2xl animate-spotlight-delay-2" />
            </div>

            {/* Main Content */}
            <div className="relative z-10 flex flex-grow items-center justify-center px-4 py-20 md:py-8">
                <div className="w-full max-w-[400px]">
                    {/* Form Card */}
                    <div className="bg-black/80 md:bg-black/75 rounded-lg px-6 py-10 md:px-12 md:py-16 backdrop-blur-md shadow-2xl shadow-black/50 animate-fade-in-up">
                        <h1 className="text-3xl font-bold text-white mb-8">{title}</h1>
                        {children}
                    </div>
                </div>
            </div>

            {/* Footer */}
            <Footer className="relative z-10 mt-0 border-t-white/10 bg-black/60 backdrop-blur-sm" />
        </div>
    );
}

/** "HOẶC" separator between the email form and the Google button. */
export function AuthDivider() {
    return (
        <div className="relative py-4">
            <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-600"></div>
            </div>
            <div className="relative flex justify-center text-xs">
                <span className="px-2 bg-black/80 text-gray-400">HOẶC</span>
            </div>
        </div>
    );
}

/** Google sign-in button; the feature is not built yet, so it shows an info toast. */
export function GoogleAuthButton({ label }: { label: string }) {
    return (
        <button
            type="button"
            onClick={() => toast.info('Chức năng đang được phát triển')}
            className="liquid-button-google w-full py-2.5 group"
        >
            <div className="google-soul-flow" />
            <div className="google-icon-wrapper">
                <svg className="w-5 h-5" viewBox="0 0 24 24">
                    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                </svg>
            </div>
            <span className="relative z-10 font-medium text-sm">
                {label}
            </span>
        </button>
    );
}
