'use client';

import React from 'react';
import BlogHeader from '@/blog/components/blog-header';
import BlogFooter from '@/blog/components/blog-footer';
import { motion } from 'framer-motion';
import { useAuth } from '@/features/auth/hooks';
import TermsPagePremium from './page.premium';

export default function TermsPage() {
  const { isActivated } = useAuth();

  if (isActivated) {
    return <TermsPagePremium />;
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
            Điều khoản sử dụng
          </h1>
          <p className="text-sm text-slate-300 leading-relaxed font-medium">
            Chào mừng bạn đến với PhePHIM News. Bằng cách truy cập và sử dụng trang web, bạn đồng ý tuân thủ và bị ràng buộc bởi các điều khoản sử dụng sau đây.
          </p>
          <h2 className="text-lg font-bold text-white uppercase tracking-wider pt-4">1. Quyền sở hữu nội dung</h2>
          <p className="text-sm text-slate-300 leading-relaxed font-medium">
            Toàn bộ nội dung bài viết đánh giá, phân tích và tin tức trên trang web là tài sản của ban biên tập PhePHIM News hoặc các cộng tác viên. Vui lòng ghi nguồn trích dẫn rõ ràng khi chia sẻ lại bất kỳ thông tin nào từ trang.
          </p>
          <h2 className="text-lg font-bold text-white uppercase tracking-wider pt-4">2. Quy tắc ứng xử và bình luận</h2>
          <p className="text-sm text-slate-300 leading-relaxed font-medium">
            Khi tham gia bình luận dưới các bài phê bình phim, người dùng phải tuân thủ chuẩn mực văn minh:
          </p>
          <ul className="list-disc pl-5 text-sm text-slate-300 space-y-1 font-medium">
            <li>Không sử dụng ngôn từ tục tĩu, kích động thù hận, hoặc đả kích cá nhân.</li>
            <li>Không đăng tải liên kết chứa phần mềm độc hại hoặc quảng cáo rác (spam).</li>
            <li>Tôn trọng sự đa dạng trong cách cảm thụ tác phẩm nghệ thuật điện ảnh của người khác.</li>
          </ul>
          <h2 className="text-lg font-bold text-white uppercase tracking-wider pt-4">3. Thay đổi điều khoản</h2>
          <p className="text-sm text-slate-300 leading-relaxed font-medium">
            Chúng tôi có quyền sửa đổi các điều khoản sử dụng này bất cứ lúc nào mà không cần thông báo trước. Việc bạn tiếp tục sử dụng trang web sau những thay đổi đó cấu thành sự chấp thuận của bạn đối với điều khoản sửa đổi.
          </p>
        </motion.div>
      </main>

      <BlogFooter />
    </div>
  );
}
