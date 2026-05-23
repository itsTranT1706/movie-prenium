'use client';

import React, { useState } from 'react';
import BlogLanding, { BlogPost } from './blog-landing';
import BlogDetailPage from './blog-detail';

interface DecoyBlogShellProps {
  categories: any[];
  initialSections: any[];
}

export default function DecoyBlogShell({ categories, initialSections }: DecoyBlogShellProps) {
  const [selectedPost, setSelectedPost] = useState<BlogPost | null>(null);

  // Fallback posts for related posts list in detail page
  const fallbackRelated: BlogPost[] = [
    {
      id: 'f-1',
      title: 'Dune: Part Two - Đỉnh cao của sử thi điện ảnh khoa học viễn tưởng hiện đại',
      slug: 'review-dune-part-two',
      excerpt: 'Hành trình của Paul Atreides tiếp tục trong một bản hùng ca đầy cát và quyền lực.',
      content: 'Dune: Part Two là minh chứng cho việc một phần tiếp theo có thể vượt qua sự mong đợi của phần đầu tiên...',
      thumbnail: 'https://images.unsplash.com/photo-1536440136628-849c177e76a1?q=80&w=600',
      createdAt: '2026-05-22T08:00:00Z',
      author: 'Phê Phim Editor',
      category: 'Spotlight'
    },
    {
      id: 'f-2',
      title: 'One Piece Live Action: Phá bỏ lời nguyền chuyển thể từ thế giới Anime/Manga',
      slug: 'one-piece-live-action-review',
      excerpt: 'Netflix đã làm được điều không tưởng khi tái hiện chân thực hành trình tìm kiếm kho báu...',
      content: 'Nhiều năm qua, các dự án live-action chuyển thể từ manga luôn là nỗi khiếp sợ...',
      thumbnail: 'https://images.unsplash.com/photo-1509281373149-e957c6296406?q=80&w=600',
      createdAt: '2026-05-21T14:30:00Z',
      author: 'Hoàng Duy (Phê Phim)',
      category: 'Spotlight'
    },
    {
      id: 'f-3',
      title: 'Glass Onion: Kẻ đâm sau lưng - Một vụ án trinh thám vô cùng lôi cuốn và thông minh',
      slug: 'glass-onion-review',
      excerpt: 'Thám tử Benoit Blanc trở lại với cuộc điều tra vụ án mạng kỳ bí trên hòn đảo tư nhân Hy Lạp...',
      content: 'Rian Johnson tiếp tục khẳng định tài năng viết kịch bản thể loại whodunit...',
      thumbnail: 'https://images.unsplash.com/photo-1594909122845-11baa439b7bf?q=80&w=600',
      createdAt: '2026-05-20T09:15:00Z',
      author: 'Minh Thư (Phê Phim)',
      category: 'Tin mới'
    }
  ];

  if (selectedPost) {
    return (
      <BlogDetailPage
        post={selectedPost}
        onBack={() => setSelectedPost(null)}
        relatedPosts={fallbackRelated}
        onSelectPost={(post) => setSelectedPost(post)}
      />
    );
  }

  return (
    <BlogLanding
      categories={categories}
      sections={initialSections}
      onSelectPost={(post) => setSelectedPost(post)}
    />
  );
}
