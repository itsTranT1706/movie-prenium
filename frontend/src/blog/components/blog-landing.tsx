'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { User as UserIcon, BookOpen, Flame, Calendar } from 'lucide-react';
import { useAuth } from '@/features/auth';
import BlogHeader from './blog-header';
import BlogFooter from './blog-footer';

export interface BlogPost {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  thumbnail: string;
  createdAt: string;
  author: string;
  category: string;
}

interface BlogLandingProps {
  categories: any[];
  sections: any[];
  onSelectPost: (post: BlogPost) => void;
}

const FALLBACK_POSTS: BlogPost[] = [
  {
    id: 'f-1',
    title: 'Dune: Part Two - Đỉnh cao của sử thi điện ảnh khoa học viễn tưởng hiện đại',
    slug: 'review-dune-part-two',
    excerpt: 'Hành trình của Paul Atreides tiếp tục trong một bản hùng ca đầy cát, quyền lực và những phân cảnh hành động choáng ngợp.',
    content: 'Dune: Part Two là minh chứng cho việc một phần tiếp theo có thể vượt qua sự mong đợi của phần đầu tiên. Đạo diễn Denis Villeneuve đã mang đến một thế giới cát vàng Arrakis sống động, sâu sắc và đầy tính triết học. Diễn xuất xuất sắc của Timothée Chalamet và Zendaya cùng âm nhạc đầy ma mị của Hans Zimmer tạo nên một tác phẩm hoàn hảo buộc phải xem trên màn ảnh lớn.',
    thumbnail: 'https://images.unsplash.com/photo-1536440136628-849c177e76a1?q=80&w=600',
    createdAt: '2026-05-22T08:00:00Z',
    author: 'Phê Phim Editor',
    category: 'Spotlight'
  },
  {
    id: 'f-2',
    title: 'One Piece Live Action: Phá bỏ lời nguyền chuyển thể từ thế giới Anime/Manga',
    slug: 'one-piece-live-action-review',
    excerpt: 'Netflix đã làm được điều không tưởng khi tái hiện chân thực hành trình tìm kiếm kho báu của băng Mũ Rơm.',
    content: 'Nhiều năm qua, các dự án live-action chuyển thể từ manga luôn là nỗi khiếp sợ của người hâm mộ. Tuy nhiên, One Piece của Netflix đã thay đổi điều đó. Nhờ sự giám sát chặt chẽ từ tác giả Eiichiro Oda, phim giữ trọn vẹn tinh thần phiêu lưu, tình đồng đội và sự hài hước nguyên bản.',
    thumbnail: 'https://images.unsplash.com/photo-1509281373149-e957c6296406?q=80&w=600',
    createdAt: '2026-05-21T14:30:00Z',
    author: 'Hoàng Duy (Phê Phim)',
    category: 'Spotlight'
  },
  {
    id: 'f-3',
    title: 'Glass Onion: Kẻ đâm sau lưng - Một vụ án trinh thám vô cùng lôi cuốn và thông minh',
    slug: 'glass-onion-review',
    excerpt: 'Thám tử Benoit Blanc trở lại với cuộc điều tra vụ án mạng kỳ bí trên hòn đảo tư nhân Hy Lạp của một tỷ phú công nghệ.',
    content: 'Rian Johnson tiếp tục khẳng định tài năng viết kịch bản thể loại whodunit (tìm ra thủ phạm) của mình. Glass Onion mang lại tiếng cười châm biếm sâu cay về giới siêu giàu bên cạnh một vụ án mạng lắt léo, đa tầng nghĩa đầy kịch tính.',
    thumbnail: 'https://images.unsplash.com/photo-1594909122845-11baa439b7bf?q=80&w=600',
    createdAt: '2026-05-20T09:15:00Z',
    author: 'Minh Thư (Phê Phim)',
    category: 'Tin mới'
  },
  {
    id: 'f-4',
    title: 'Xu hướng Điện ảnh 2026: Phim độc lập kinh phí thấp trỗi dậy mạnh mẽ',
    slug: 'low-budget-indie-cinema-2026',
    excerpt: 'Không cần dàn sao hạng A hay kỹ xảo đắt đỏ, các nhà làm phim trẻ đang chinh phục khán giả bằng những kịch bản gốc độc đáo.',
    content: 'Năm 2026 đánh dấu bước chuyển mình lớn của phòng vé toàn cầu khi các bom tấn siêu anh hùng dần giảm nhiệt, nhường chỗ cho những câu chuyện đời thường đầy cảm xúc của dòng phim độc lập.',
    thumbnail: 'https://images.unsplash.com/photo-1485846234645-a62644f84728?q=80&w=600',
    createdAt: '2026-05-19T16:00:00Z',
    author: 'Phê Phim Team',
    category: 'Tin mới'
  }
];

export function BlogLanding({ categories, sections, onSelectPost }: BlogLandingProps) {
  const [selectedCategorySlug, setSelectedCategorySlug] = useState<string>('all');

  const dbPosts: BlogPost[] = [];
  if (sections && sections.length > 0) {
    sections.forEach((sec) => {
      if (sec.posts && sec.posts.length > 0) {
        sec.posts.forEach((p: any) => {
          if (!dbPosts.some((item) => item.slug === p.slug)) {
            dbPosts.push({
              id: p.id,
              title: p.title,
              slug: p.slug,
              excerpt: p.excerpt || '',
              content: p.content || '',
              thumbnail: p.thumbnail || 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?q=80&w=600',
              createdAt: p.createdAt,
              author: p.authorName || 'Phê Phim',
              category: sec.name || 'Điện ảnh',
            });
          }
        });
      }
    });
  }

  const activePosts = dbPosts.length > 0 ? dbPosts : FALLBACK_POSTS;

  const displayCategories = categories.length > 0 ? categories : [
    { id: 'c-all', name: 'Tất cả bài viết', slug: 'all' },
    { id: 'c-1', name: 'Tin tức', slug: 'spotlight' },
    { id: 'c-2', name: 'Đánh giá', slug: 'tin-moi' }
  ];

  const filteredPosts = selectedCategorySlug === 'all'
    ? activePosts
    : activePosts.filter(p => p.category.toLowerCase().includes(selectedCategorySlug.toLowerCase()) || p.slug.includes(selectedCategorySlug));

  const coverStory = filteredPosts[0] || FALLBACK_POSTS[0];
  const gridPosts = filteredPosts.slice(1);

  return (
    <div className="min-h-screen bg-[#07070a] text-slate-100 font-sans antialiased selection:bg-emerald-500 selection:text-black flex flex-col w-full">
      <BlogHeader />

      {/* ── HERO CATEGORIES ─────────────────────────────────────────── */}
      <section className="px-4 md:px-8 pt-8 max-w-7xl mx-auto w-full">
        <div className="flex items-center gap-3 overflow-x-auto pb-4 scrollbar-none">
          <button
            onClick={() => setSelectedCategorySlug('all')}
            className={`px-4 py-1.5 text-xs font-bold rounded-full border transition-all whitespace-nowrap cursor-pointer ${
              selectedCategorySlug === 'all'
                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                : 'bg-slate-900/60 text-slate-400 border-slate-800 hover:text-slate-200 hover:border-slate-700'
            }`}
          >
            Tất cả tin tức
          </button>
          {displayCategories.map((cat) => {
            const isSelected = selectedCategorySlug === cat.slug;
            return (
              <button
                key={cat.id}
                onClick={() => setSelectedCategorySlug(cat.slug)}
                className={`px-4 py-1.5 text-xs font-bold rounded-full border transition-all whitespace-nowrap cursor-pointer ${
                  isSelected
                    ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                    : 'bg-slate-900/60 text-slate-400 border-slate-800 hover:text-slate-200 hover:border-slate-700'
                }`}
              >
                {cat.name}
              </button>
            );
          })}
        </div>
      </section>

      {/* ── SPOTLIGHT COVER STORY ───────────────────────────────────── */}
      {coverStory && (
        <section className="px-4 md:px-8 pt-4 max-w-7xl mx-auto w-full">
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            onClick={() => onSelectPost(coverStory)}
            className="group relative rounded-2xl overflow-hidden border border-slate-800/80 bg-slate-900/40 cursor-pointer shadow-xl hover:shadow-2xl transition-all duration-300"
          >
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/40 to-transparent z-10" />
            
            <div className="aspect-[16/9] md:aspect-[21/9] w-full overflow-hidden">
              <img
                src={coverStory.thumbnail}
                alt={coverStory.title}
                className="w-full h-full object-cover group-hover:scale-[1.03] transition-all duration-[1.5s] ease-out"
              />
            </div>

            <div className="absolute bottom-0 left-0 right-0 p-6 md:p-10 z-20 space-y-3">
              <div className="flex items-center gap-3">
                <span className="px-2.5 py-0.5 bg-emerald-500 text-slate-950 text-[9px] font-black uppercase tracking-wider rounded transform -rotate-1">
                  {coverStory.category}
                </span>
                <span className="text-slate-400 text-xs flex items-center gap-1">
                  <Calendar className="w-3 h-3" />
                  {new Date(coverStory.createdAt).toLocaleDateString('vi-VN')}
                </span>
              </div>
              <h2 className="text-xl md:text-3xl lg:text-4xl font-extrabold text-white group-hover:text-emerald-400 transition-colors leading-tight max-w-4xl uppercase">
                {coverStory.title}
              </h2>
              <p className="text-slate-300 text-xs md:text-sm max-w-2xl line-clamp-2 font-medium">
                {coverStory.excerpt}
              </p>
              <div className="flex items-center gap-2 pt-2">
                <div className="w-6 h-6 rounded-full bg-slate-800 flex items-center justify-center border border-slate-700">
                  <UserIcon className="w-3 h-3 text-slate-400" />
                </div>
                <span className="text-[11px] font-bold text-slate-300">{coverStory.author}</span>
              </div>
            </div>
          </motion.div>
        </section>
      )}

      {/* ── ARTICLES GRID ───────────────────────────────────────────── */}
      <section className="px-4 md:px-8 py-12 max-w-7xl mx-auto w-full space-y-8 flex-grow">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <h3 className="text-lg font-bold flex items-center gap-2 uppercase tracking-wide">
            <Flame className="w-4 h-4 text-emerald-400" />
            Bài viết nổi bật khác
          </h3>
        </div>

        {gridPosts.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {gridPosts.map((post, idx) => (
              <motion.div
                key={post.id}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: idx * 0.05 }}
                onClick={() => onSelectPost(post)}
                className="group flex flex-col bg-slate-900/30 border border-slate-800/80 rounded-xl overflow-hidden cursor-pointer hover:border-slate-700/60 hover:bg-slate-900/50 transition-all duration-300"
              >
                <div className="aspect-video w-full overflow-hidden relative">
                  <img
                    src={post.thumbnail}
                    alt={post.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-all duration-500"
                  />
                  <span className="absolute top-3 left-3 px-2 py-0.5 bg-slate-950/80 backdrop-blur-md text-emerald-400 text-[9px] font-black uppercase tracking-wider rounded border border-slate-800">
                    {post.category}
                  </span>
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-2">
                    <span className="text-[10px] text-slate-500 font-bold block">
                      {new Date(post.createdAt).toLocaleDateString('vi-VN')}
                    </span>
                    <h4 className="font-extrabold text-sm text-slate-200 group-hover:text-emerald-400 transition-colors line-clamp-2 leading-snug">
                      {post.title}
                    </h4>
                    <p className="text-xs text-slate-400 line-clamp-3 leading-relaxed font-medium">
                      {post.excerpt}
                    </p>
                  </div>
                  <div className="flex items-center justify-between border-t border-slate-800/60 pt-3">
                    <span className="text-[10px] font-bold text-slate-400">{post.author}</span>
                    <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest flex items-center gap-1">
                      <BookOpen className="w-3 h-3" />
                      Đọc thêm
                    </span>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        ) : (
          <div className="py-20 text-center border border-dashed border-slate-800 rounded-xl">
            <p className="text-sm text-slate-500 italic">Không tìm thấy bài viết nào phù hợp.</p>
          </div>
        )}
      </section>

      <BlogFooter />
    </div>
  );
}

export default BlogLanding;
