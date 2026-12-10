import { Geist_Mono } from 'next/font/google';

/** Mono face for admin figures, timestamps and counts (timecode feel). */
export const adminMono = Geist_Mono({
    subsets: ['latin'],
    weight: ['400', '500'],
    variable: '--font-admin-mono-face',
    display: 'swap',
});
