'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, User as UserIcon, Calendar, MessageSquare, Send, ThumbsUp, Flame, AlertCircle } from 'lucide-react';
import { useAuth } from '@/features/auth';
import { BlogPost } from './blog-landing';
import BlogHeader from './blog-header';
import BlogFooter from './blog-footer';

interface BlogDetailPageProps {
  post: BlogPost;
  onBack: () => void;
  relatedPosts: BlogPost[];
  onSelectPost: (post: BlogPost) => void;
}

interface MockComment {
  id: string;
  userName: string;
  avatar?: string;
  content: string;
  createdAt: string;
  likes: number;
}

const INITIAL_MOCK_COMMENTS: Record<string, MockComment[]> = {
  'review-dune-part-two': [
    { id: 'c-1', userName: 'Phan Phim Real', content: 'Phần 2 này Denis Villeneuve làm đỉnh thực sự. Cảnh cưỡi sâu cát IMAX xem rợn hết cả tóc gáy!', createdAt: '2026-05-22T09:00:00Z', likes: 24 },
    { id: 'c-2', userName: 'MovieCritique', content: 'Diễn xuất của Austin Butler vai Feyd-Rautha quá xuất sắc, lấn lướt cả Timothee.', createdAt: '2026-05-22T10:15:00Z', likes: 18 }
  ],
  'one-piece-live-action-review': [
    { id: 'c-3', userName: 'OtakuManga', content: 'Lúc đầu lo sợ lại thảm họa như Death Note, nhưng xem xong thì thở phào nhẹ nhõm. Quá tuyệt vời!', createdAt: '2026-05-21T15:00:00Z', likes: 32 },
    { id: 'c-4', userName: 'NamiFan', content: 'Emily Rudd đóng Nami xinh xỉu, tạo hình nhân vật cực kỳ sát nguyên tác.', createdAt: '2026-05-21T16:20:00Z', likes: 15 }
  ]
};

export function BlogDetailPage({ post, onBack, relatedPosts, onSelectPost }: BlogDetailPageProps) {
  const { user } = useAuth();
  const [commentText, setCommentText] = useState('');
  const [comments, setComments] = useState<MockComment[]>(() => {
    return INITIAL_MOCK_COMMENTS[post.slug] || [
      { id: 'c-def-1', userName: 'Khán giả trung lập', content: 'Bài viết rất hay, phân tích sâu sắc. Rất mong chờ các bài tiếp theo của ban biên tập.', createdAt: '2026-05-21T06:00:00Z', likes: 5 }
    ];
  });

  const handlePostComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !commentText.trim()) return;

    const newComment: MockComment = {
      id: `c-${Date.now()}`,
      userName: user.name || user.email,
      content: commentText.trim(),
      createdAt: new Date().toISOString(),
      likes: 0
    };

    setComments((prev) => [...prev, newComment]);
    setCommentText('');
  };

  return (
    <div className="min-h-screen bg-[#07070a] text-slate-100 font-sans antialiased flex flex-col w-full">
      <BlogHeader />

      {/* ── BACK ACTION BAR ────────────────────────────────────────── */}
      <div className="max-w-7xl mx-auto w-full px-4 md:px-8 pt-6">
        <button
          onClick={onBack}
          className="flex items-center gap-2 text-slate-400 hover:text-white transition-colors text-xs font-bold uppercase tracking-wider cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Trở lại danh sách
        </button>
      </div>

      <main className="max-w-7xl mx-auto px-4 md:px-8 py-6 flex-grow w-full">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
          
          {/* ── LEFT: MAIN ARTICLE CONTENT ───────────────────────────── */}
          <div className="lg:col-span-2 space-y-8">
            <motion.article
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="space-y-6"
            >
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <span className="px-2 py-0.5 bg-emerald-500 text-slate-950 text-[10px] font-black uppercase tracking-wider rounded">
                    {post.category}
                  </span>
                  <span className="text-slate-400 text-xs flex items-center gap-1">
                    <Calendar className="w-3 h-3" />
                    {new Date(post.createdAt).toLocaleDateString('vi-VN')}
                  </span>
                </div>
                <h1 className="text-2xl md:text-4xl lg:text-5xl font-black text-white leading-tight uppercase tracking-tight">
                  {post.title}
                </h1>
                
                <div className="flex items-center gap-3 border-y border-slate-800/80 py-4">
                  <div className="w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center border border-slate-700">
                    <UserIcon className="w-4 h-4 text-slate-400" />
                  </div>
                  <div>
                    <span className="text-xs font-bold text-slate-200 block">{post.author}</span>
                    <span className="text-[10px] text-slate-500">Chuyên viên phê bình điện ảnh</span>
                  </div>
                </div>
              </div>

              {/* Cover Image */}
              <div className="rounded-xl overflow-hidden border border-slate-800">
                <img
                  src={post.thumbnail}
                  alt={post.title}
                  className="w-full h-auto object-cover max-h-[450px]"
                />
              </div>

              {/* Detailed Text Content */}
              <div className="text-slate-300 text-sm md:text-base leading-relaxed space-y-4 whitespace-pre-line font-medium">
                {post.content}
              </div>
            </motion.article>

            {/* ── COMMENTS SECTION ─────────────────────────────────── */}
            <section className="border-t border-slate-800 pt-10 space-y-6">
              <h3 className="text-lg font-bold flex items-center gap-2 uppercase tracking-wide">
                <MessageSquare className="w-4 h-4 text-emerald-400" />
                Thảo luận ({comments.length})
              </h3>

              {user ? (
                <form onSubmit={handlePostComment} className="flex gap-3 items-start">
                  <div className="w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center border border-slate-700">
                    <UserIcon className="w-4 h-4 text-slate-400" />
                  </div>
                  <div className="flex-1 space-y-2">
                    <textarea
                      value={commentText}
                      onChange={(e) => setCommentText(e.target.value)}
                      placeholder="Chia sẻ ý kiến của bạn về bài viết này..."
                      className="w-full bg-slate-900 border border-slate-800 rounded-lg p-3 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition-colors"
                      rows={3}
                    />
                    <div className="flex justify-end">
                      <button
                        type="submit"
                        disabled={!commentText.trim()}
                        className="flex items-center gap-1.5 px-4 py-1.5 bg-emerald-500 disabled:bg-slate-800 hover:bg-emerald-400 text-slate-950 disabled:text-slate-600 text-xs font-bold rounded-lg transition-all cursor-pointer"
                      >
                        <Send className="w-3.5 h-3.5" />
                        Gửi bình luận
                      </button>
                    </div>
                  </div>
                </form>
              ) : (
                <div className="bg-slate-900/40 border border-slate-800/80 rounded-xl p-4 flex items-center gap-3">
                  <AlertCircle className="w-5 h-5 text-emerald-400 shrink-0 animate-bounce" />
                  <p className="text-xs text-slate-400 font-medium">
                    Bạn cần{' '}
                    <a href="/login" className="text-emerald-400 font-bold hover:underline">
                      Đăng nhập
                    </a>{' '}
                    hoặc{' '}
                    <a href="/register" className="text-emerald-400 font-bold hover:underline">
                      Đăng ký
                    </a>{' '}
                    thành viên để tham gia bình luận bài viết này.
                  </p>
                </div>
              )}

              {/* Comments list */}
              <div className="space-y-4 pt-4">
                {comments.map((comm) => (
                  <div key={comm.id} className="flex gap-3 bg-slate-900/20 border border-slate-900/60 p-4 rounded-xl">
                    <div className="w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center border border-slate-700">
                      <UserIcon className="w-4 h-4 text-slate-400" />
                    </div>
                    <div className="flex-1 space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-200">{comm.userName}</span>
                        <span className="text-[10px] text-slate-500">
                          {new Date(comm.createdAt).toLocaleDateString('vi-VN')}
                        </span>
                      </div>
                      <p className="text-xs text-slate-300 font-medium leading-relaxed">
                        {comm.content}
                      </p>
                      <div className="flex items-center gap-2 pt-2 text-[10px] text-slate-500">
                        <button className="flex items-center gap-1 hover:text-emerald-400 transition-colors cursor-pointer">
                          <ThumbsUp className="w-3 h-3" />
                          <span>Thích ({comm.likes})</span>
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>

          {/* ── RIGHT: RELATED/SIDEBAR ARTICLES ──────────────────────── */}
          <div className="space-y-6">
            <h3 className="text-sm font-bold flex items-center gap-2 uppercase tracking-wider border-b border-slate-800 pb-2">
              <Flame className="w-4 h-4 text-emerald-400" />
              Bài viết liên quan
            </h3>

            <div className="space-y-4">
              {relatedPosts.filter(p => p.id !== post.id).slice(0, 4).map((rel) => (
                <div
                  key={rel.id}
                  onClick={() => onSelectPost(rel)}
                  className="group flex gap-3 bg-slate-900/20 border border-slate-900/40 p-3 rounded-lg cursor-pointer hover:border-slate-800/80 hover:bg-slate-900/40 transition-all duration-300"
                >
                  <div className="w-20 aspect-video rounded-md overflow-hidden shrink-0">
                    <img
                      src={rel.thumbnail}
                      alt={rel.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  </div>
                  <div className="space-y-1">
                    <h4 className="text-xs font-bold text-slate-300 group-hover:text-emerald-400 transition-colors line-clamp-2 leading-snug">
                      {rel.title}
                    </h4>
                    <span className="text-[9px] text-slate-500 font-medium block">
                      {new Date(rel.createdAt).toLocaleDateString('vi-VN')}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

        </div>
      </main>

      <BlogFooter />
    </div>
  );
}

export default BlogDetailPage;
