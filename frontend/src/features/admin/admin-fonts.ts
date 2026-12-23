import { Inter, JetBrains_Mono } from 'next/font/google';

/** Admin UI face. AdminCN uses Geist, which has no Vietnamese glyphs; Inter is the closest with them. */
export const adminSans = Inter({
    subsets: ['latin', 'vietnamese'],
    weight: ['400', '500', '600'],
    variable: '--font-admin-sans-face',
    display: 'swap',
});

/** Mono face for admin figures, timestamps and counts. */
export const adminMono = JetBrains_Mono({
    subsets: ['latin', 'vietnamese'],
    weight: ['400', '500'],
    variable: '--font-admin-mono-face',
    display: 'swap',
});

/** Classes that expose both font variables and switch on the admin theme tokens. */
export const adminThemeClasses = ['admin-theme', adminSans.variable, adminMono.variable];
