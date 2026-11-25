'use client';

import React, { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { toast } from 'sonner';
import { reviewService, ReviewCategory } from '@/features/reviews/api/review.service';
import { reviewSectionService, ReviewSection } from '@/features/reviews/api/review-section.service';
import { ReviewEditorView } from '@/features/reviews/components/editor/review-editor-view';
import { ContentBlock } from '@/features/reviews/components/editor/review-editor.shared';

export default function VisualReviewEditor() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const initialSectionId = searchParams.get('sectionId');
    const initialCategorySlug = searchParams.get('categorySlug');

    const [loading, setLoading] = useState(false);
    const [categories, setCategories] = useState<ReviewCategory[]>([]);
    const [sections, setSections] = useState<ReviewSection[]>([]);
    const [selectedTab, setSelectedTab] = useState<string>(initialCategorySlug || 'review-phim');
    const [selectedSectionId, setSelectedSectionId] = useState<string>(initialSectionId || '');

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
        async function loadCategories() {
            const result = await reviewService.getCategories();
            if (result.success && result.data) setCategories(result.data);
        }
        loadCategories();
    }, []);

    useEffect(() => {
        async function loadSections() {
            if (selectedTab) {
                const result = await reviewSectionService.getAdminSections(selectedTab);
                if (result.success && result.data) {
                    setSections(result.data);
                    // Only auto-select if not already selected from query param
                    if (!selectedSectionId && result.data.length > 0) {
                        setSelectedSectionId(result.data[0].id);
                    }
                }
            }
        }
        loadSections();
    }, [selectedTab]);

    const handleSubmit = async (e?: React.MouseEvent) => {
        if (e) e.preventDefault();
        
        console.log('[ReviewEditor] Bắt đầu xuất bản...', { meta, blocks, selectedTab });
        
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
            
            // Tự động tạo Category nếu trong DB chưa có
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
            
            console.log('[ReviewEditor] Payload gửi đi:', payload);

            const result = await reviewService.createReview(payload);
            
            console.log('[ReviewEditor] Phản hồi từ API:', result);

            if (result.success) {
                toast.success('Đăng bài thành công!');
                router.push('/admin/reviews');
            } else {
                toast.error(result.error || 'Lỗi đăng bài');
            }
        } catch (error: any) {
            console.error('[ReviewEditor] Lỗi ngoại lệ khi gọi API:', error);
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
