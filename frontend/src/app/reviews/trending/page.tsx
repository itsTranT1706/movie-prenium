'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';

// --- Mock Data ---
const FEATURED_ARTICLE = {
    id: '1',
    title: 'New on Netflix in May 2026',
    excerpt: 'Stream Remarkably Bright Creatures, Swapped, Lord of the Flies, and more.',
    image: 'https://dnm.nflximg.net/api/v6/BvVbc2Wxr2w6QuoANoSpJKEIWjQ/AAAAQVHJEDFn3XdGp3U1rPZVQvyqi4dRBvwr-irDdpjBCQMm-JYamISXQvhuv-KJ_zvbTdjdBebEO0IaKouEIvCpEqb5HPqwMoOYR5CTvKYdtklH9PL2N-Ciy6AiWpNK5MHfmBK0C_t8jw_dMIZohU7EXz9PIBY.jpg?r=fe0',
    category: 'NEW ON NETFLIX',
    author: 'Ashley Lee',
    date: 'MAY 1',
    slug: 'new-on-netflix-may-2026'
};

const BASED_ON_WATCHED = [
    {
        id: 'w1',
        title: 'Create Your Own ONE PIECE Adventure with Season 2–Inspired Lego Sets',
        excerpt: 'The new builds will be available Aug. 1.',
        image: 'https://images.unsplash.com/photo-1608889825103-eb5ed706fc64?q=80&w=2000&auto=format&fit=crop',
        category: 'NEWS',
        slug: 'one-piece-lego'
    },
    {
        id: 'w2',
        title: 'In "Hidden Strike," Jackie Chan and John Cena Take Down the Bad Guys',
        excerpt: 'The action film follows the dynamic duo as they navigate a dangerous mission.',
        image: 'https://images.unsplash.com/photo-1536440136628-849c177e76a1?q=80&w=1925&auto=format&fit=crop',
        category: 'DEEP DIVE',
        slug: 'hidden-strike'
    },
    {
        id: 'w3',
        title: 'Phantom Lawyer: What to Know About the K-Drama',
        excerpt: 'The legal dramedy follows a lawyer who seeks justice for the undead.',
        image: 'https://images.unsplash.com/photo-1509281373149-e957c6296406?q=80&w=2069&auto=format&fit=crop',
        category: 'DEEP DIVE',
        slug: 'phantom-lawyer'
    }
];

const LATEST_NEWS = [
    {
        id: 'n1',
        title: 'Harlan Coben Invites You to Enter The Woods in a New UK Adaptation',
        date: 'APRIL 29',
        image: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?q=80&w=1974&auto=format&fit=crop',
        category: 'NEWS',
    },
    {
        id: 'n2',
        title: 'The Whisper Man Will Come for You This August',
        date: 'APRIL 29',
        image: 'https://images.unsplash.com/photo-1485846234645-a62644f84728?q=80&w=2059&auto=format&fit=crop',
        category: 'NEWS',
    },
    {
        id: 'n3',
        title: 'Stranger Things: Tales From \'85 Will Return for Season 2',
        date: 'APRIL 29',
        image: 'https://images.unsplash.com/photo-1533488765986-dfa2a9939acd?q=80&w=1934&auto=format&fit=crop',
        category: 'NEWS',
    }
];

export default function TrendingReviewsPage() {
    const subNavLinks = [
        { label: 'HOME', href: '/reviews', active: false },
        { label: 'TOP 10', href: '/reviews/top-10', active: false },
        { label: 'TRENDING', href: '/reviews/trending', active: true },
        { label: 'NEWS', href: '/reviews/news', active: false },
        { label: 'MOVIES', href: '/reviews/movies', active: false },
        { label: 'PODCASTS', href: '/reviews/podcasts', active: false },
    ];

    return (
        <main className="min-h-screen bg-white text-black font-sans selection:bg-[#3b5bf5] selection:text-white">
            {/* --- Premium Curved Header (Blue Version for Trending) --- */}
            <header className="relative bg-[#3b5bf5] pt-12 lg:pt-16 pb-0 overflow-x-clip">
                <div className="container mx-auto px-4 relative z-10">
                    {/* Brand Branding */}
                    <div className="text-center mb-10 lg:mb-14 select-none">
                        <Link href="/reviews">
                            <h2 className="text-4xl lg:text-6xl font-[900] tracking-[-0.05em] text-white leading-none">
                                PheREVIEWS
                            </h2>
                        </Link>
                        <p className="text-[8px] lg:text-[10px] font-black tracking-[0.4em] text-white/70 mt-2 uppercase">
                            BY PHEPHIM
                        </p>
                    </div>

                    {/* Primary Sub Navigation with Horizontal Line */}
                    <div className="relative max-w-5xl mx-auto mb-2 lg:mb-4 z-40">
                        <nav className="flex items-center justify-center gap-6 lg:gap-10 text-[9px] lg:text-[11px] font-black tracking-[0.15em] text-white/80 uppercase relative z-10 pb-1.5 overflow-x-auto no-scrollbar">
                            {subNavLinks.map((link) => (
                                <Link 
                                    key={link.label} 
                                    href={link.href}
                                    className={`hover:text-white transition-all relative pb-1.5 whitespace-nowrap ${
                                        link.active ? 'text-white' : 'text-white/60'
                                    }`}
                                >
                                    {link.label}
                                    {link.active && (
                                        <div className="absolute bottom-0 left-0 w-full h-[3px] bg-white z-20"></div>
                                    )}
                                </Link>
                            ))}
                        </nav>
                        <div className="absolute bottom-0 left-0 w-full h-[1px] bg-white/20 z-0"></div>
                    </div>

                    {/* Secondary Sub Navigation (Tags/Topics) */}
                    <div className="max-w-5xl mx-auto mb-6 lg:mb-8 relative z-40">
                        <nav className="flex items-center justify-center gap-4 lg:gap-6 text-[8px] lg:text-[9px] font-black tracking-widest text-white/60 uppercase overflow-x-auto no-scrollbar py-2">
                            {['For You', 'One Piece', 'Bridgerton', 'The Gray Man', 'News', 'Movies', 'What to Watch'].map((tag, i) => (
                                <React.Fragment key={tag}>
                                    <Link href="#" className="hover:text-white transition-colors whitespace-nowrap">{tag}</Link>
                                    {i < 6 && <span className="w-[1px] h-3 bg-white/20 hidden lg:block" />}
                                </React.Fragment>
                            ))}
                        </nav>
                    </div>

                    {/* The Featured Hero (In Flow, Overlapping via Negative Margin) */}
                    <div className="relative w-full max-w-[1440px] mx-auto z-30 mb-[-50px] lg:mb-[-150px]">
                        <Link href={`/reviews/${FEATURED_ARTICLE.slug}`} className="group block">
                            <div className="relative aspect-video lg:aspect-[2/1] rounded-sm overflow-hidden shadow-[0_40px_100px_rgba(0,0,0,0.6)] transition-transform duration-700 group-hover:scale-[1.005]">
                                <Image
                                    src={FEATURED_ARTICLE.image}
                                    alt={FEATURED_ARTICLE.title}
                                    fill
                                    className="object-cover"
                                    priority
                                />
                                <div className="absolute inset-0 bg-black/5 group-hover:bg-transparent transition-colors" />
                            </div>
                        </Link>
                    </div>
                </div>

                {/* The Concave Curve Effect (White section curving up) */}
                <div className="absolute bottom-0 left-[-10%] w-[120%] h-32 bg-white rounded-[50%_50%_0_0] transform translate-y-1/2 z-20"></div>
            </header>

            {/* --- Content Section --- */}
            <section className="relative w-full pt-24 lg:pt-48 pb-20">
                <div className="container mx-auto px-4 max-w-6xl relative z-10">
                    
                    {/* Featured Article Meta */}
                    <div className="flex flex-col items-center text-center gap-4 mb-24">
                        <div className="max-w-3xl mx-auto">
                            <p className="text-[10px] lg:text-xs font-black text-red-600 tracking-[0.2em] mb-4 uppercase">
                                {FEATURED_ARTICLE.category}
                            </p>
                            <h1 className="text-4xl lg:text-6xl font-[900] tracking-tight leading-[1.1] mb-6">
                                {FEATURED_ARTICLE.title}
                            </h1>
                            <p className="text-lg lg:text-xl text-gray-600 font-medium mb-6">
                                {FEATURED_ARTICLE.excerpt}
                            </p>
                            <div className="flex items-center justify-center gap-4 text-[9px] lg:text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                                <span>BY {FEATURED_ARTICLE.author}</span>
                                <span>{FEATURED_ARTICLE.date}</span>
                            </div>
                        </div>
                    </div>

                    {/* Based on What You've Watched Section */}
                    <div className="mb-24">
                        <h3 className="text-3xl lg:text-4xl font-[900] tracking-tight mb-8 uppercase">
                            BASED ON WHAT YOU'VE WATCHED
                        </h3>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                            {BASED_ON_WATCHED.map((article) => (
                                <Link href={`/reviews/${article.slug}`} key={article.id} className="group flex flex-col">
                                    <div className="relative aspect-[3/2] rounded-sm overflow-hidden mb-4">
                                        <Image
                                            src={article.image}
                                            alt={article.title}
                                            fill
                                            className="object-cover transition-transform duration-500 group-hover:scale-105"
                                        />
                                    </div>
                                    <p className="text-[10px] font-black text-red-600 tracking-[0.2em] mb-2 uppercase">
                                        {article.category}
                                    </p>
                                    <h4 className="text-xl lg:text-2xl font-[900] leading-tight mb-2 group-hover:text-red-600 transition-colors">
                                        {article.title}
                                    </h4>
                                    <p className="text-sm text-gray-600 line-clamp-2">
                                        {article.excerpt}
                                    </p>
                                </Link>
                            ))}
                        </div>
                    </div>

                </div>
            </section>

            {/* Latest News Section (Slightly blue background) */}
            <section className="bg-[#f0f3fa] py-20">
                <div className="container mx-auto px-4 max-w-6xl">
                    <h3 className="text-3xl lg:text-4xl font-[900] tracking-tight mb-10 uppercase">
                        LATEST NEWS
                    </h3>
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
                        {/* Large Featured News Card */}
                        <div className="lg:col-span-2">
                            <Link href="#" className="group block">
                                <div className="relative aspect-video bg-black rounded-sm overflow-hidden mb-6 flex items-center justify-center">
                                    <h2 className="text-6xl md:text-8xl font-[900] text-[#e50914] tracking-tighter transition-transform duration-500 group-hover:scale-110">
                                        NETFLIX
                                    </h2>
                                </div>
                                <p className="text-[10px] font-black text-gray-800 tracking-[0.2em] mb-2 uppercase">
                                    NEWS
                                </p>
                                <h4 className="text-3xl lg:text-4xl font-[900] leading-tight mb-4 group-hover:text-blue-600 transition-colors">
                                    Narnia: The Magician's Nephew Will Roar to Life with Global Eventized Release in 2027
                                </h4>
                                <p className="text-base text-gray-600 mb-4">
                                    Greta Gerwig's epic adventure film to open in IMAX and theaters worldwide in February and on Netflix in April.
                                </p>
                                <div className="text-[9px] font-bold text-gray-500 uppercase tracking-wider">
                                    BY TUDUM STAFF &nbsp;&nbsp; MAY 2
                                </div>
                            </Link>
                        </div>

                        {/* Right Sidebar - Small News Cards */}
                        <div className="flex flex-col gap-8">
                            {LATEST_NEWS.map((news) => (
                                <Link href="#" key={news.id} className="group flex gap-4 border-b border-gray-200 pb-8 last:border-0">
                                    <div className="flex-1 flex flex-col justify-center">
                                        <p className="text-[9px] font-black text-gray-800 tracking-[0.2em] mb-1 uppercase">
                                            {news.category}
                                        </p>
                                        <h5 className="text-base font-[900] leading-tight mb-2 group-hover:text-blue-600 transition-colors">
                                            {news.title}
                                        </h5>
                                        <p className="text-[9px] font-bold text-gray-400 uppercase tracking-wider">
                                            {news.date}
                                        </p>
                                    </div>
                                    <div className="relative w-24 h-24 flex-shrink-0 rounded-sm overflow-hidden">
                                        <Image
                                            src={news.image}
                                            alt={news.title}
                                            fill
                                            className="object-cover transition-transform duration-500 group-hover:scale-110"
                                        />
                                    </div>
                                </Link>
                            ))}
                        </div>
                    </div>
                </div>
            </section>

            {/* --- Tudum Style Black Footer with Concave Curve --- */}
            <footer className="relative bg-black pt-32 pb-16 text-white mt-[-2px]">
                {/* Convex Black Curve (Black curving up into the gray section above) */}
                <div className="absolute top-0 left-[-10%] w-[120%] h-24 bg-black rounded-[50%_50%_0_0] -translate-y-full z-10 pointer-events-none"></div>

                <div className="container mx-auto px-4 max-w-6xl relative z-20 flex flex-col items-center text-center">
                    {/* Back to Top Button */}
                    <button 
                        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                        className="absolute -top-32 lg:-top-36 left-1/2 -translate-x-1/2 bg-[#e50914] hover:bg-[#b80710] transition-colors text-white text-[10px] font-black tracking-widest uppercase py-3 px-6 rounded-full flex items-center gap-2"
                    >
                        ^ Back To Top
                    </button>

                    <div className="flex flex-col md:flex-row items-center justify-between w-full max-w-3xl mb-12 gap-10 md:gap-0">
                        {/* Tudum Logo Left */}
                        <div className="text-left">
                            <h2 className="text-4xl font-[900] tracking-[-0.05em] leading-none">TUDUM</h2>
                            <p className="text-[8px] font-black tracking-[0.4em] text-white/70 mt-1 uppercase">BY NETFLIX</p>
                        </div>

                        {/* Footer Links Right */}
                        <div className="flex flex-col gap-4 text-center md:text-right text-[11px] font-[900] tracking-widest uppercase">
                            <Link href="#" className="hover:text-gray-400 transition-colors">About Tudum</Link>
                            <Link href="#" className="hover:text-gray-400 transition-colors">Netflix House</Link>
                            <Link href="#" className="hover:text-gray-400 transition-colors">Netflix Shop</Link>
                            <Link href="#" className="hover:text-gray-400 transition-colors">Podcasts</Link>
                            <button className="mt-2 border border-white/30 hover:border-white transition-colors px-6 py-2 rounded-full text-[10px] w-max mx-auto md:mx-0 md:ml-auto">
                                Sign Into Netflix
                            </button>
                        </div>
                    </div>

                    {/* Bottom Legal Links */}
                    <div className="flex flex-wrap items-center justify-center gap-4 text-[10px] text-gray-400">
                        <Link href="#" className="hover:text-white transition-colors">Home</Link>
                        <Link href="#" className="hover:text-white transition-colors">Privacy</Link>
                        <Link href="#" className="hover:text-white transition-colors">Terms Of Use</Link>
                        <Link href="#" className="hover:text-white transition-colors">Cookie Preferences</Link>
                        <span>© 2026 Netflix</span>
                    </div>
                </div>
            </footer>
        </main>
    );
}
