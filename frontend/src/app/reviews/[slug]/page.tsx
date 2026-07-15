'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { motion, AnimatePresence } from 'framer-motion';
import { Loader2, ArrowLeft, Share2, Bookmark, Copy, Check, Facebook, Twitter, Send, X, Code, Linkedin, Mail, Link as LinkIcon, ChevronLeft, ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { toast } from 'sonner';
import { reviewService, ReviewPost, ReviewCategory } from '@/features/reviews/api/review.service';

const DEFAULT_COLOR = '#004d37';

function getYouTubeID(url: string) {
    if (!url) return '';
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
    const match = url.match(regExp);
    return (match && match[2].length === 11) ? match[2] : url;
}

export default function ReviewDetailPage() {
    const { slug } = useParams();
    const [data, setData] = useState<{ post: ReviewPost; movieData?: any } | null>(null);
    const [categories, setCategories] = useState<ReviewCategory[]>([]);
    const [sectionPosts, setSectionPosts] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [isScrolled, setIsScrolled] = useState(false);
    const [isShareModalOpen, setIsShareModalOpen] = useState(false);
    const [isCopied, setIsCopied] = useState(false);
    const scrollRef = React.useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handleScroll = () => {
            setIsScrolled(window.scrollY > 400);
        };
        window.addEventListener('scroll', handleScroll);
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    useEffect(() => {
        loadData();
    }, [slug]);

    const loadData = async () => {
        setLoading(true);
        const [detailResult, categoriesResult] = await Promise.all([
            reviewService.getReviewDetail(slug as string),
            reviewService.getCategories()
        ]);

        if (detailResult.success && detailResult.data) {
            setData(detailResult.data);
            
            // Fetch section posts if sectionId exists
            const post = detailResult.data.post;
            const primaryCat = post.categories?.[0];

            if (post.sectionId && primaryCat) {
                const sectionResult = await reviewService.getCategorySections(primaryCat.slug);
                if (sectionResult.success && sectionResult.data) {
                    const currentSection = sectionResult.data.find((s: any) => s.id === post.sectionId);
                    if (currentSection && currentSection.posts) {
                        setSectionPosts(currentSection.posts);
                    }
                }
            }
        }
        if (categoriesResult.success && categoriesResult.data) setCategories(categoriesResult.data);
        
        setLoading(false);
    };

    const handleShare = () => {
        setIsShareModalOpen(true);
    };

    const copyToClipboard = async () => {
        try {
            await navigator.clipboard.writeText(window.location.href);
            setIsCopied(true);
            toast.success('Đã sao chép liên kết');
            setTimeout(() => setIsCopied(false), 2000);
        } catch (err) {
            toast.error('Không thể sao chép liên kết');
        }
    };

    const shareSocial = (platform: string) => {
        const url = encodeURIComponent(window.location.href);
        const text = encodeURIComponent(data?.post.title || '');
        
        let shareUrl = '';
        switch (platform) {
            case 'facebook':
                shareUrl = `https://www.facebook.com/sharer/sharer.php?u=${url}`;
                break;
            case 'twitter':
                shareUrl = `https://twitter.com/intent/tweet?url=${url}&text=${text}`;
                break;
            case 'linkedin':
                shareUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${url}`;
                break;
            case 'email':
                shareUrl = `mailto:?subject=${text}&body=${url}`;
                break;
            case 'telegram':
                shareUrl = `https://t.me/share/url?url=${url}&text=${text}`;
                break;
        }
        
        if (shareUrl) {
            window.open(shareUrl, '_blank', 'width=600,height=400');
        }
    };

    const handleBookmark = () => {
        // Simple mock bookmark for now
        toast.info('Tính năng Bookmark đang được phát triển');
    };

    const scrollNav = (direction: 'left' | 'right') => {
        if (scrollRef.current) {
            const { scrollLeft, clientWidth } = scrollRef.current;
            const scrollTo = direction === 'left' ? scrollLeft - 200 : scrollLeft + 200;
            scrollRef.current.scrollTo({ left: scrollTo, behavior: 'smooth' });
        }
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-black flex items-center justify-center">
                <Loader2 className="w-8 h-8 text-white animate-spin" />
            </div>
        );
    }

    if (!data) {
        return (
            <div className="min-h-screen bg-black flex flex-col items-center justify-center text-white">
                <p className="text-xl font-bold opacity-40 uppercase tracking-widest">Không tìm thấy bài viết</p>
                <Link href="/reviews" className="mt-6 text-white/60 flex items-center gap-2 font-bold uppercase text-xs hover:text-white">
                    <ArrowLeft className="w-4 h-4" /> Quay lại
                </Link>
            </div>
        );
    }

    const { post, movieData } = data;
    const primaryCategory = post.categories?.[0];
    const currentCategory = categories.find(c => c.id === primaryCategory?.id || c.slug === primaryCategory?.slug);
    const themeColor = post.color || currentCategory?.color || DEFAULT_COLOR;

    const navTabs = [
        { label: 'Home', href: '/reviews', active: false },
        ...categories.map(cat => ({
            label: cat.name,
            href: `/reviews?category=${cat.slug}`,
            active: post.categories?.some(pc => pc.id === cat.id || pc.slug === cat.slug)
        }))
    ];

    return (
        <div className="min-h-screen" style={{ backgroundColor: themeColor, overflowX: 'hidden' }}>

            {/* ── 1. HEADER ─────────────────────────────────────────────── */}
            <header className="pt-24 pb-0 px-6 text-center">
                <Link href="/reviews" className="inline-block group">
                    <motion.div
                        initial={{ y: -20, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        className="flex flex-col items-center"
                    >
                        <h1 className="text-6xl md:text-8xl font-black tracking-[-0.08em] text-white leading-none font-archivo uppercase">
                            PheREVIEWS
                        </h1>
                        <span className="text-[10px] md:text-xs font-black uppercase tracking-[0.6em] text-white/60 mt-1 group-hover:text-white transition-colors">
                            By PhePhim
                        </span>
                    </motion.div>
                </Link>
                
                <nav className="mt-4 max-w-4xl mx-auto relative">
                    <div className="flex items-center justify-center gap-6 md:gap-10 pb-1.5 border-b border-white/10">
                        {navTabs.map((tab) => (
                            <Link 
                                key={tab.label}
                                href={tab.href}
                                className={`text-[10px] md:text-[11px] font-black uppercase tracking-widest transition-all relative pb-1.5 ${
                                    tab.active ? 'text-white' : 'text-white/40 hover:text-white/80'
                                }`}
                            >
                                {tab.label}
                                {tab.active && (
                                    <motion.div 
                                        layoutId="activeTab"
                                        className="absolute bottom-0 left-0 right-0 h-0.5 bg-white" 
                                    />
                                )}
                            </Link>
                        ))}
                    </div>

                    {/* For You Row */}
                    {sectionPosts.length > 0 && (
                        <div className="relative flex items-center justify-center group/nav">
                            {/* Left Button */}
                            <button 
                                onClick={() => scrollNav('left')}
                                className="absolute left-0 z-10 p-1 bg-gradient-to-r from-black/50 to-transparent text-white opacity-0 group-hover/nav:opacity-100 transition-opacity"
                            >
                                <ChevronLeft className="w-4 h-4" />
                            </button>

                            <div className="flex items-center gap-3 py-2 px-6 overflow-x-auto no-scrollbar whitespace-nowrap" ref={scrollRef}>
                                <span className="text-[10px] font-black text-white uppercase tracking-[0.2em] flex-shrink-0">For You</span>
                                <div className="h-4 w-[1px] bg-white/20 flex-shrink-0" />
                                <div className="flex items-center gap-3">
                                    {sectionPosts.slice(0, 12).map((p, i) => (
                                        <React.Fragment key={p.id}>
                                            <Link 
                                                href={`/reviews/${p.slug}`}
                                                className={`text-[9px] font-black uppercase tracking-widest transition-all ${
                                                    p.slug === slug ? 'text-white underline underline-offset-4' : 'text-white/40 hover:text-white/70'
                                                }`}
                                            >
                                                {p.title}
                                            </Link>
                                            {i < Math.min(sectionPosts.length, 12) - 1 && (
                                                <div className="h-3 w-[1px] bg-white/10 flex-shrink-0" />
                                            )}
                                        </React.Fragment>
                                    ))}
                                </div>
                            </div>

                            {/* Right Button */}
                            <button 
                                onClick={() => scrollNav('right')}
                                className="absolute right-0 z-10 p-1 bg-gradient-to-l from-black/50 to-transparent text-white opacity-0 group-hover/nav:opacity-100 transition-opacity"
                            >
                                <ChevronRight className="w-4 h-4" />
                            </button>
                        </div>
                    )}
                </nav>
            </header>

            {/* ── 2. BACKDROP ─────────────────────────────────────────────── */}
            <div className="flex justify-center px-8 md:px-20 pt-2 relative z-20">
                <motion.div
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.8 }}
                    className="w-full relative overflow-hidden shadow-2xl"
                    style={{ maxWidth: '760px', aspectRatio: '16/9' }}
                >
                    <img
                        src={post.backdrop || post.thumbnail || ''}
                        className="w-full h-full object-cover"
                        alt={post.title}
                    />
                    {post.logoUrl && (
                        <div className="absolute inset-0 flex items-end justify-center p-8 pb-4">
                            <img
                                src={post.logoUrl}
                                className="max-w-[80%] max-h-[40%] object-contain drop-shadow-2xl"
                                alt="Movie Logo"
                            />
                        </div>
                    )}
                </motion.div>
            </div>

            {/* ── 3. WHITE ARCH PANEL ────────────────────────────────────── */}
            <div
                className="relative bg-white text-black z-10"
                style={{
                    marginTop: '-40px',
                    marginLeft: '-10%',
                    width: '120%',
                    borderRadius: '50% 50% 0 0 / 80px 80px 0 0',
                    paddingTop: '60px',
                    paddingBottom: '20px',
                    paddingLeft: '10%',
                    paddingRight: '10%',
                }}
            >
                <article className="max-w-[760px] mx-auto px-6 pb-32 break-words">
                    <div className="text-center space-y-1.5 mb-8">
                        {!post.logoUrl && (
                            <span 
                                className="inline-block text-[10px] font-black uppercase tracking-[0.4em]"
                                style={{ color: themeColor }}
                            >
                                {primaryCategory?.name}
                            </span>
                        )}

                        <h2 className="text-4xl md:text-5xl font-black tracking-tight leading-[1.05] font-archivo uppercase text-neutral-900 max-w-2xl mx-auto">
                            {post.title}
                        </h2>

                        {post.excerpt && (
                            <p className="text-sm md:text-base text-neutral-500 font-medium leading-relaxed max-w-xl mx-auto">
                                {post.excerpt}
                            </p>
                        )}

                        <div className="flex items-center justify-center gap-3 pt-1 text-[9px] font-black uppercase tracking-[0.2em] text-neutral-400">
                            <span>BY <span className="text-neutral-900">{post.authorId || 'PhePhim'}</span></span>
                            <span className="w-1 h-1 rounded-full bg-neutral-300" />
                            <span>
                                {new Date(post.createdAt).toLocaleDateString('vi-VN', {
                                    day: '2-digit', month: 'long', year: 'numeric',
                                })}
                            </span>
                        </div>
                    </div>

                    <div className="prose prose-lg max-w-none prose-headings:font-black prose-p:text-zinc-700 prose-p:leading-relaxed">
                        <ReactMarkdown 
                            remarkPlugins={[remarkGfm]}
                            components={{
                                p: ({ children }) => {
                                    // Handle the case where the paragraph is just "@[youtube](...)"
                                    // ReactMarkdown parses this as "@" + Link
                                    const childrenArray = React.Children.toArray(children);
                                    if (childrenArray.length >= 2 && childrenArray[0] === '@') {
                                        const possibleLink = childrenArray[1] as any;
                                        if (possibleLink?.props?.children === 'youtube') {
                                            const videoId = getYouTubeID(possibleLink.props.href);
                                            return (
                                                <div className="aspect-video w-full my-12 bg-black shadow-2xl">
                                                    <iframe
                                                        className="w-full h-full"
                                                        src={`https://www.youtube.com/embed/${videoId}`}
                                                        title="YouTube video player"
                                                        frameBorder="0"
                                                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                                        allowFullScreen
                                                    ></iframe>
                                                </div>
                                            );
                                        }
                                    }
                                    return <p>{children}</p>;
                                },
                                a: ({ href, children }) => {
                                    // Fallback for youtube links not starting with @
                                    if (children === 'youtube' || (typeof href === 'string' && (href.includes('youtube.com') || href.includes('youtu.be')))) {
                                        const videoId = getYouTubeID(href || '');
                                        return (
                                            <div className="aspect-video w-full my-12 bg-black shadow-2xl">
                                                <iframe
                                                    className="w-full h-full"
                                                    src={`https://www.youtube.com/embed/${videoId}`}
                                                    title="YouTube video player"
                                                    frameBorder="0"
                                                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                                    allowFullScreen
                                                ></iframe>
                                            </div>
                                        );
                                    }
                                    return <a href={href} target="_blank" rel="noopener noreferrer">{children}</a>;
                                }
                            }}
                        >
                            {post.content}
                        </ReactMarkdown>
                    </div>

                    {movieData && (
                        <div className="mt-20 p-8 bg-zinc-50 rounded-3xl flex flex-col md:flex-row items-center gap-8">
                            <div className="w-32 h-48 overflow-hidden shadow-xl flex-shrink-0">
                                <img src={movieData.posterPath} className="w-full h-full object-cover" alt="" />
                            </div>
                            <div className="flex-1 space-y-3 text-center md:text-left">
                                <h4 className="text-[10px] font-black uppercase tracking-widest" style={{ color: themeColor }}>Phim liên quan</h4>
                                <h3 className="text-xl font-black">{movieData.title}</h3>
                                <p className="text-sm text-black/60 line-clamp-3">{movieData.overview}</p>
                                <Link
                                    href={`/watch/${movieData.slug}`}
                                    className="inline-block px-6 py-3 bg-black text-white rounded-full text-xs font-bold uppercase tracking-widest hover:opacity-80 transition-all"
                                >
                                    Xem phim ngay
                                </Link>
                            </div>
                        </div>
                    )}
                </article>
            </div>

            {/* ── 4. FOOTER ─────────────────────────────────────────────── */}
            <footer 
                className="bg-black text-white relative z-20"
                style={{
                    width: '120%',
                    marginLeft: '-10%',
                    marginTop: '-80px',
                    borderRadius: '50% 50% 0 0 / 100px 100px 0 0',
                    paddingTop: '100px',
                    paddingBottom: '60px',
                    paddingLeft: '10%',
                    paddingRight: '10%',
                }}
            >
                <div className="max-w-6xl mx-auto flex flex-col sm:flex-row justify-between items-center gap-6">
                    <div className="flex items-center gap-3">
                        <img 
                            src="/logo-phephim-remake.webp" 
                            alt="PhePhim Logo" 
                            className="h-10 w-auto object-contain scale-[1.5] origin-left mr-6"
                        />
                        <span className="text-xs text-gray-500">© {new Date().getFullYear()} Một người đam mê phim ảnh</span>
                    </div>

                    <nav className="flex flex-wrap justify-center gap-6">
                        {[
                            { href: '/about', label: 'About' },
                            { href: '/terms', label: 'Terms' },
                            { href: '/privacy', label: 'Privacy' },
                            { href: '/dmca', label: 'DMCA' },
                            { href: '/contact', label: 'Contact' },
                        ].map((link) => (
                            <Link
                                key={link.href}
                                href={link.href}
                                className="text-xs text-gray-500 hover:text-gray-300 transition-colors font-bold uppercase tracking-widest"
                            >
                                {link.label}
                            </Link>
                        ))}
                    </nav>
                </div>
            </footer>

            {/* Sidebar actions */}
            <div className="fixed right-6 top-1/2 -translate-y-1/2 hidden xl:flex flex-col gap-3 z-50">
                <button 
                    onClick={handleShare}
                    className={`p-3 rounded-full transition-all duration-300 shadow-lg ${
                        isScrolled 
                        ? 'bg-black text-white hover:bg-gray-900 scale-110' 
                        : 'bg-white/10 hover:bg-white/20 text-white backdrop-blur-md border border-white/10'
                    }`}
                    title="Chia sẻ bài viết"
                >
                    <Share2 className="w-4 h-4" />
                </button>
                <button 
                    onClick={handleBookmark}
                    className={`p-3 rounded-full transition-all duration-300 shadow-lg ${
                        isScrolled 
                        ? 'bg-black text-white hover:bg-gray-900 scale-110' 
                        : 'bg-white/10 hover:bg-white/20 text-white backdrop-blur-md border border-white/10'
                    }`}
                    title="Lưu bài viết"
                >
                    <Bookmark className="w-4 h-4" />
                </button>
            </div>

            {/* ── 5. MODALS ─────────────────────────────────────────────── */}
            <AnimatePresence>
                {isShareModalOpen && (
                    <div className="fixed inset-0 z-[100] flex items-center justify-center px-4">
                        {/* Backdrop */}
                        <motion.div 
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setIsShareModalOpen(false)}
                            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
                        />
                        
                        {/* Modal Content */}
                        <motion.div 
                            initial={{ scale: 0.9, opacity: 0, y: 20 }}
                            animate={{ scale: 1, opacity: 1, y: 0 }}
                            exit={{ scale: 0.9, opacity: 0, y: 20 }}
                            className="relative w-full max-w-sm bg-white rounded-[32px] overflow-hidden shadow-2xl"
                        >
                            <div className="p-8">
                                <div className="flex justify-between items-center mb-8">
                                    <h3 className="text-xl font-bold text-gray-900">Chia sẻ bài viết</h3>
                                    <button 
                                        onClick={() => setIsShareModalOpen(false)}
                                        className="p-2 hover:bg-gray-100 rounded-full text-gray-400 hover:text-gray-900 transition-colors"
                                    >
                                        <X className="w-5 h-5" />
                                    </button>
                                </div>

                                <div className="space-y-10">
                                    {/* Social Media Grid */}
                                    <div className="grid grid-cols-5 gap-2">
                                        {[
                                            { id: 'embed', icon: Code, label: 'Embed', bg: 'bg-[#E8F5E9]', color: 'text-[#2E7D32]' },
                                            { id: 'facebook', icon: Facebook, label: 'Facebook', bg: 'bg-[#E3F2FD]', color: 'text-[#1565C0]' },
                                            { id: 'twitter', icon: Twitter, label: 'Twitter', bg: 'bg-[#E1F5FE]', color: 'text-[#039BE5]' },
                                            { id: 'linkedin', icon: Linkedin, label: 'LinkedIn', bg: 'bg-[#E8EAF6]', color: 'text-[#283593]' },
                                            { id: 'email', icon: Mail, label: 'Email', bg: 'bg-[#FFF3E0]', color: 'text-[#EF6C00]' },
                                        ].map((social) => (
                                            <button 
                                                key={social.id}
                                                onClick={() => social.id === 'embed' ? toast.info('Tính năng nhúng đang được phát triển') : shareSocial(social.id)}
                                                className="flex flex-col items-center gap-2 group"
                                            >
                                                <div className={`w-12 h-12 ${social.bg} rounded-full flex items-center justify-center transition-transform group-hover:scale-110`}>
                                                    <social.icon className={`w-5 h-5 ${social.color}`} />
                                                </div>
                                                <span className="text-[10px] font-medium text-gray-500 group-hover:text-gray-900">{social.label}</span>
                                            </button>
                                        ))}
                                    </div>

                                    {/* Large Copy Link Button */}
                                    <button 
                                        onClick={copyToClipboard}
                                        className="w-full bg-[#F5F5F7] hover:bg-[#EEEEF0] py-4 rounded-2xl flex items-center justify-center gap-3 transition-all active:scale-95 group"
                                    >
                                        {isCopied ? (
                                            <>
                                                <Check className="w-5 h-5 text-green-600" />
                                                <span className="text-sm font-bold text-gray-900">Đã sao chép!</span>
                                            </>
                                        ) : (
                                            <>
                                                <LinkIcon className="w-5 h-5 text-gray-900 group-hover:rotate-12 transition-transform" />
                                                <span className="text-sm font-bold text-gray-900">Copy Link</span>
                                            </>
                                        )}
                                    </button>
                                </div>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
}
