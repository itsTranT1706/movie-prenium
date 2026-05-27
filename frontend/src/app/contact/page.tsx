'use client';

import React, { useState } from 'react';
import BlogHeader from '@/blog/components/blog-header';
import BlogFooter from '@/blog/components/blog-footer';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import { useAuth } from '@/features/auth/hooks';
import ContactPagePremium from './page.premium';

export default function ContactPage() {
  const { isActivated } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    setTimeout(() => {
      setSending(false);
      toast.success('Gửi liên hệ thành công! Ban biên tập sẽ phản hồi sớm nhất qua email.');
      setName('');
      setEmail('');
      setMessage('');
    }, 1500);
  };

  if (isActivated) {
    return <ContactPagePremium />;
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
            Liên hệ với chúng tôi
          </h1>
          <p className="text-sm text-slate-300 leading-relaxed font-medium">
            Mọi ý kiến đóng góp, bài viết cộng tác hoặc yêu cầu quảng cáo truyền thông xin vui lòng gửi về ban biên tập theo mẫu dưới đây.
          </p>

          <form onSubmit={handleSubmit} className="space-y-4 pt-4 max-w-xl">
            <div>
              <label className="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1.5">Họ và tên</label>
              <input
                type="text"
                placeholder="Nhập họ tên của bạn"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="w-full px-4 py-3 bg-slate-950/60 border border-slate-800 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/30 rounded-xl text-white text-xs placeholder-slate-500 focus:outline-none transition-all"
              />
            </div>
            <div>
              <label className="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1.5">Địa chỉ Email</label>
              <input
                type="email"
                placeholder="Nhập địa chỉ email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full px-4 py-3 bg-slate-950/60 border border-slate-800 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/30 rounded-xl text-white text-xs placeholder-slate-500 focus:outline-none transition-all"
              />
            </div>
            <div>
              <label className="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1.5">Nội dung tin nhắn</label>
              <textarea
                placeholder="Nhập nội dung bạn muốn liên hệ..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                required
                rows={5}
                className="w-full px-4 py-3 bg-slate-950/60 border border-slate-800 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/30 rounded-xl text-white text-xs placeholder-slate-500 focus:outline-none transition-all resize-none"
              />
            </div>
            <button
              type="submit"
              disabled={sending}
              className="px-6 py-3 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-slate-950 text-xs font-black uppercase tracking-wider rounded-xl transition-all shadow-lg shadow-emerald-500/10 cursor-pointer disabled:opacity-50"
            >
              {sending ? 'Đang gửi...' : 'Gửi liên hệ'}
            </button>
          </form>
        </motion.div>
      </main>

      <BlogFooter />
    </div>
  );
}
