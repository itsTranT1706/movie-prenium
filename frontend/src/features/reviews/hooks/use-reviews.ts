import { useState, useEffect } from 'react';
import { reviewService, ReviewCategory, ReviewPost } from '../api/review.service';

export function useReviews() {
    const [categories, setCategories] = useState<ReviewCategory[]>([]);
    const [activeCategory, setActiveCategory] = useState<string | null>(null);
    const [posts, setPosts] = useState<ReviewPost[]>([]);
    const [loading, setLoading] = useState(true);
    const [pagination, setPagination] = useState<any>(null);

    useEffect(() => {
        async function init() {
            try {
                const catResult = await reviewService.getCategories();
                if (catResult.success && catResult.data && catResult.data.length > 0) {
                    setCategories(catResult.data);
                    // Set first category as active by default if not set
                    if (!activeCategory) {
                        setActiveCategory(catResult.data[0].slug);
                    }
                }
            } catch (error) {
                console.error('Failed to load categories', error);
            }
        }
        init();
    }, []);

    useEffect(() => {
        if (!activeCategory) return;

        async function loadPosts() {
            setLoading(true);
            try {
                if (activeCategory) {
                    const result = await reviewService.getReviewsByCategory(activeCategory);
                    if (result.success && result.data) {
                        setPosts(result.data);
                        setPagination(result.pagination);
                    }
                }
            } catch (error) {
                console.error('Failed to load posts', error);
            } finally {
                setLoading(false);
            }
        }
        loadPosts();
    }, [activeCategory]);

    return {
        categories,
        activeCategory,
        setActiveCategory,
        posts,
        loading,
        pagination
    };
}
