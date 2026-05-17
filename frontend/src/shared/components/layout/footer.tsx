import Link from 'next/link';
import { cn } from '@/shared/lib/utils';

interface FooterProps {
    className?: string;
}

/**
 * Footer Component
 * - Minimal, clean
 * - Premium streaming platform style
 */
export default function Footer({ className }: FooterProps) {
    const links = [
        { href: '/about', label: 'About' },
        { href: '/terms', label: 'Terms' },
        { href: '/privacy', label: 'Privacy' },
        { href: '/dmca', label: 'DMCA' },
        { href: '/contact', label: 'Contact' },
    ];

    return (
        <footer className={cn("border-t border-gray-800/50 mt-8", className)}>
            <div className="w-full px-4 md:px-12 lg:px-16 2xl:px-12 py-6">
                <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
                    {/* Logo & Copyright */}
                    <div className="flex items-center gap-3">
                        <img 
                            src="/logo-phephim-remake.png" 
                            alt="PhePhim Logo" 
                            className="h-10 w-auto object-contain scale-[1.5] origin-left mr-6"
                        />
                        <span className="text-xs text-gray-500">© {new Date().getFullYear()} Một người đam mê phim ảnh</span>
                    </div>

                    {/* Links */}
                    <nav className="flex flex-wrap justify-center gap-4">
                        {links.map((link) => (
                            <Link
                                key={link.href}
                                href={link.href}
                                className="text-xs text-gray-500 hover:text-gray-300 transition-colors"
                            >
                                {link.label}
                            </Link>
                        ))}
                    </nav>
                </div>
            </div>
        </footer>
    );
}
