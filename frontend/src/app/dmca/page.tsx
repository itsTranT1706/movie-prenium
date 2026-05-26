'use client';

import React from 'react';
import BlogHeader from '@/blog/components/blog-header';
import BlogFooter from '@/blog/components/blog-footer';
import { motion } from 'framer-motion';
import { useAuth } from '@/features/auth/hooks';
import DmcaPagePremium from './page.premium';

export default function DmcaPage() {
  const { isActivated } = useAuth();

  if (isActivated) {
    return <DmcaPagePremium />;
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
            Bản quyền tác giả (DMCA)
          </h1>
          <p className="text-sm text-slate-300 leading-relaxed font-medium">
            PhePHIM News tôn trọng quyền sở hữu trí tuệ của người khác và yêu cầu người dùng cũng thực hiện tương tự. Mọi bài viết phê bình, tóm tắt và đánh giá phim trên trang đều tuân thủ nguyên tắc &ldquo;sử dụng hợp lý&rdquo; (Fair Use) của luật bản quyền, nhằm mục đích đưa tin, bình luận và thảo luận học thuật.
          </p>
          <h2 className="text-lg font-bold text-white uppercase tracking-wider pt-4">Báo cáo vi phạm</h2>
          <p className="text-sm text-slate-300 leading-relaxed font-medium">
            Nếu bạn là chủ sở hữu bản quyền hoặc đại diện được ủy quyền của chủ sở hữu bản quyền và tin rằng bất kỳ nội dung nào trên trang web của chúng tôi vi phạm bản quyền của bạn, vui lòng gửi thông báo bằng văn bản cho ban quản trị qua trang Liên hệ, cung cấp đầy đủ thông tin chi tiết bao gồm:
          </p>
          <ul className="list-disc pl-5 text-sm text-slate-300 space-y-2 font-medium">
            <li>Link bài viết chứa nội dung được cho là vi phạm.</li>
            <li>Bằng chứng chứng minh bạn là chủ sở hữu hợp pháp của tác phẩm gốc.</li>
            <li>Thông tin liên hệ của bạn (Email, Số điện thoại).</li>
          </ul>
          <p className="text-sm text-slate-300 leading-relaxed font-medium">
            Chúng tôi cam kết sẽ xem xét và gỡ bỏ các nội dung vi phạm nhanh nhất có thể (thường trong vòng 48 giờ làm việc) sau khi nhận được yêu cầu hợp lệ.
          </p>
        </motion.div>
      </main>

      <BlogFooter />
    </div>
  );
}
