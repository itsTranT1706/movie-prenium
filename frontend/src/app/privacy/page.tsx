'use client';

import React from 'react';
import BlogHeader from '@/blog/components/blog-header';
import BlogFooter from '@/blog/components/blog-footer';
import { motion } from 'framer-motion';
import { useAuth } from '@/features/auth/hooks';
import PrivacyPagePremium from './page.premium';

export default function PrivacyPage() {
  const { isActivated } = useAuth();

  if (isActivated) {
    return <PrivacyPagePremium />;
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
            Chính sách bảo mật
          </h1>
          <p className="text-sm text-slate-300 leading-relaxed font-medium">
            PhePHIM News cam kết bảo mật tuyệt đối thông tin cá nhân của bạn. Chính sách bảo mật này giải thích cách chúng tôi thu thập, sử dụng và bảo vệ thông tin của bạn khi bạn sử dụng trang web.
          </p>
          <h2 className="text-lg font-bold text-white uppercase tracking-wider pt-4">1. Thu thập thông tin</h2>
          <p className="text-sm text-slate-300 leading-relaxed font-medium">
            Chúng tôi chỉ thu thập các thông tin cơ bản khi bạn đăng ký thành viên (Email, Tên hiển thị) để phục vụ cho việc gửi bản tin hoặc cho phép bạn thảo luận, bình luận dưới bài viết.
          </p>
          <h2 className="text-lg font-bold text-white uppercase tracking-wider pt-4">2. Sử dụng thông tin</h2>
          <p className="text-sm text-slate-300 leading-relaxed font-medium">
            Thông tin của bạn sẽ được sử dụng để:
          </p>
          <ul className="list-disc pl-5 text-sm text-slate-300 space-y-1 font-medium">
            <li>Cá nhân hóa trải nghiệm đọc tin tức của bạn.</li>
            <li>Quản lý hệ thống bình luận văn minh trên trang.</li>
            <li>Gửi email thông báo hoặc trả lời thư liên hệ.</li>
          </ul>
          <h2 className="text-lg font-bold text-white uppercase tracking-wider pt-4">3. Cookie trình duyệt</h2>
          <p className="text-sm text-slate-300 leading-relaxed font-medium">
            Chúng tôi sử dụng cookie để lưu trữ các tùy chọn cá nhân của bạn (như lưu trạng thái đăng nhập) nhằm mang lại trải nghiệm duyệt web mượt mà hơn. Bạn hoàn toàn có thể chọn tắt cookie trong cài đặt trình duyệt.
          </p>
        </motion.div>
      </main>

      <BlogFooter />
    </div>
  );
}
