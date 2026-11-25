'use client';

import React, { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { toast } from 'sonner';
import { reviewService, ReviewCategory } from '@/features/reviews/api/review.service';
import { reviewSectionService, ReviewSection } from '@/features/reviews/api/review-section.service';
import { ReviewEditorView } from '@/features/reviews/components/editor/review-editor-view';
import { BlockType, ContentBlock, TAB_COLORS } from '@/features/reviews/components/editor/review-editor.shared';

export default function VisualReviewEditor() {
    const router = useRouter();
    const params = useParams();
    const slug = params.slug as string;
    
    const [loading, setLoading] = useState(false);
    const [categories, setCategories] = useState<ReviewCategory[]>([]);
    const [sections, setSections] = useState<ReviewSection[]>([]);
    const [selectedTab, setSelectedTab] = useState<string>('review-phim');
    const [selectedSectionId, setSelectedSectionId] = useState<string>('');
    const [reviewId, setReviewId] = useState<string>('');

    const [meta, setMeta] = useState({
        title: '',
        excerpt: '',
        backdrop: '',
        logoUrl: '',
        color: '#004d37',
        movieSlug: '',
        tmdbId: '',
        author: 'Admin PhePhim',
        isFeatured: false
    });

    const [blocks, setBlocks] = useState<ContentBlock[]>([
        { id: '1', type: 'text', value: '' }
    ]);

    useEffect(() => {
        async function init() {
            const catRes = await reviewService.getCategories();
            if (catRes.success && catRes.data) setCategories(catRes.data);

            if (slug) {
                const detailRes = await reviewService.getReviewDetail(slug);
                if (detailRes.success && detailRes.data?.post) {
                    const post = detailRes.data.post;
                    setReviewId(post.id);
                    setMeta({
                        title: post.title || '',
                        excerpt: post.excerpt || '',
                        backdrop: post.backdrop || '',
                        logoUrl: post.logoUrl || '',
                        color: post.color || '#004d37',
                        movieSlug: post.movieSlug || '',
                        tmdbId: post.tmdbId ? post.tmdbId.toString() : '',
                        author: post.authorId || 'Admin PhePhim',
                        isFeatured: post.isFeatured || false
                    });

                    // Parse content into blocks
                    if (post.content) {
                        const parsedBlocks = post.content.split('\n\n').filter(Boolean).map((str: string, index: number) => {
                            let type: BlockType = 'text';
                            let value = str;
                            if (str.startsWith('![image](')) {
                                type = 'image';
                                value = str.replace('![image](', '').replace(')', '');
                            } else if (str.startsWith('@[youtube](')) {
                                type = 'video';
                                value = str.replace('@[youtube](', '').replace(')', '');
                            }
                            return { id: `block-${index}`, type, value };
                        });
                        if (parsedBlocks.length > 0) setBlocks(parsedBlocks);
                    }

                    if (post.category && post.category !== 'Uncategorized') {
                        const matchedCat = catRes.data?.find((c: any) => c.name === post.category || c.slug === post.category);
                        if (matchedCat) setSelectedTab(matchedCat.slug);
                        else {
                            const tabSlug = Object.keys(TAB_COLORS).find(key => key.replace('-', ' ').toLowerCase() === post.category?.toLowerCase());
                            if (tabSlug) setSelectedTab(tabSlug);
                        }
                    }

                    if ((post as any).sectionId) {
                        setSelectedSectionId((post as any).sectionId);
                    }
                }
            }
        }
        init();
    }, [slug]);

    useEffect(() => {
        async function loadSections() {
            if (selectedTab) {
                const result = await reviewSectionService.getAdminSections(selectedTab);
                if (result.success && result.data) {
                    setSections(result.data);
                }
            }
        }
        loadSections();
    }, [selectedTab]);

    const handleSubmit = async (e?: React.MouseEvent) => {
        if (e) e.preventDefault();
        
        if (!meta.title || meta.title.trim() === '') {
            toast.error('Vui lòng nhập tiêu đề bài viết (ở giữa màn hình)');
            return;
        }
        
        setLoading(true);
        try {
            const content = blocks.map(b => {
                if (b.type === 'text') return b.value;
                if (b.type === 'image') return `![image](${b.value})`;
                if (b.type === 'video') return `@[youtube](${b.value})`;
                return '';
            }).join('\n\n');

            let category = categories.find(c => c.slug === selectedTab);
            
            if (!category) {
                const categoryNames: Record<string, string> = {
                    'review-phim': 'Review Phim',
                    'top-phim': 'Top Phim',
                    'what-to-watch': 'What to Watch',
                    'news': 'Tin tức'
                };
                const newCatResult = await reviewService.createCategory({
                    name: categoryNames[selectedTab] || selectedTab,
                    layoutType: selectedTab === 'top-phim' ? 'SIDEBAR_LIST' : 'SPOTLIGHT'
                });
                
                if (newCatResult.success && newCatResult.data) {
                    category = newCatResult.data;
                    setCategories([...categories, category]);
                }
            }
            
            const payload = {
                title: meta.title,
                content: content,
                excerpt: meta.excerpt,
                backdrop: meta.backdrop,
                thumbnail: meta.backdrop,
                logoUrl: meta.logoUrl,
                color: meta.color,
                movieSlug: meta.movieSlug,
                tmdbId: meta.tmdbId ? parseInt(meta.tmdbId) : undefined,
                categoryIds: category ? [category.id] : [],
                sectionId: selectedSectionId || undefined,
                isFeatured: meta.isFeatured
            };
            
            if (reviewId) {
                const result = await reviewService.updateReview(reviewId, payload);
                if (result.success) {
                    toast.success('Cập nhật bài thành công!');
                    router.push('/admin/reviews');
                } else {
                    toast.error(result.error || 'Lỗi cập nhật bài');
                }
            } else {
                const result = await reviewService.createReview(payload);
                if (result.success) {
                    toast.success('Đăng bài thành công!');
                    router.push('/admin/reviews');
                } else {
                    toast.error(result.error || 'Lỗi đăng bài');
                }
            }
        } catch (error: any) {
            toast.error(error?.message || 'Lỗi ngoại lệ khi gọi API');
        } finally {
            setLoading(false);
        }
    };

    return (
        <ReviewEditorView
            meta={meta}
            setMeta={setMeta}
            blocks={blocks}
            setBlocks={setBlocks}
            categories={categories}
            sections={sections}
            selectedTab={selectedTab}
            setSelectedTab={setSelectedTab}
            selectedSectionId={selectedSectionId}
            setSelectedSectionId={setSelectedSectionId}
            loading={loading}
            handleSubmit={handleSubmit}
        />
    );
}
