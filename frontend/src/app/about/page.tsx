'use client';

import React from 'react';
import BlogHeader from '@/blog/components/blog-header';
import BlogFooter from '@/blog/components/blog-footer';
import { motion } from 'framer-motion';
import { useAuth } from '@/features/auth/hooks';
import AboutPagePremium from './page.premium';

export default function AboutPage() {
  const { isActivated } = useAuth();

  if (isActivated) {
    return <AboutPagePremium />;
  }

  return (
    <div className="min-h-screen bg-[#07070a] text-slate-100 font-sans antialiased flex flex-col justify-between w-full">
      <BlogHeader />

      <main className="max-w-3xl mx-auto px-4 py-12 flex-grow w-full space-y-6">
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="space-y-6"
        >
          <h1 className="text-3xl font-black uppercase tracking-tight text-white border-b border-slate-800 pb-3">
            Về chúng tôi - PhePHIM News
          </h1>
          <p className="text-sm text-slate-300 leading-relaxed font-medium">
            PhePHIM News là cổng thông tin và đánh giá điện ảnh độc lập hàng đầu tại Việt Nam. Được thành lập bởi một nhóm những người đam mê phim ảnh, chúng tôi mang tới những phân tích sắc bén, đánh giá trung lập và tin tức nhanh nhất về các tác phẩm điện ảnh trong nước và quốc tế.
          </p>
          <h2 className="text-lg font-bold text-white uppercase tracking-wider pt-4">Sứ mệnh của chúng tôi</h2>
          <p className="text-sm text-slate-300 leading-relaxed font-medium">
            Chúng tôi tin rằng mỗi bộ phim là một tác phẩm nghệ thuật cần được trân trọng và thảo luận sâu sắc. Mục tiêu của PhePHIM News là xây dựng một không gian trao đổi văn minh, kết nối các tâm hồn yêu phim và giúp khán giả tìm kiếm được những tác phẩm điện ảnh thực sự chất lượng.
          </p>
          <h2 className="text-lg font-bold text-white uppercase tracking-wider pt-4">Đội ngũ biên tập</h2>
          <p className="text-sm text-slate-300 leading-relaxed font-medium">
            Đội ngũ của chúng tôi bao gồm các cây bút phê bình điện ảnh tự do, những người theo dõi sát sao từng chuyển động của môn nghệ thuật thứ bảy. Mọi bài viết đều thể hiện quan điểm cá nhân trung thực và sâu sắc của tác giả.
          </p>
        </motion.div>
      </main>

      <BlogFooter />
    </div>
  );
}
