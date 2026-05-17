'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Save, Loader2, Sparkles } from 'lucide-react';
import { apiClient } from '@/shared/lib/api';
import { toast } from 'sonner';
import { cn } from '@/shared/lib/utils';

interface CuratedListFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  list?: any | null;
  onSuccess: () => void;
}

export function CuratedListFormModal({ isOpen, onClose, list, onSuccess }: CuratedListFormModalProps) {
  const isEditing = !!list;
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    key: '',
    title: '',
    layoutType: 'POSTER_ROW',
    description: '',
    isActive: true,
  });

  useEffect(() => {
    if (list) {
      setFormData({
        key: list.key,
        title: list.title,
        layoutType: list.layoutType,
        description: list.description || '',
        isActive: list.isActive,
      });
    } else {
      setFormData({
        key: '',
        title: '',
        layoutType: 'POSTER_ROW',
        description: '',
        isActive: true,
      });
    }
  }, [list, isOpen]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? (e.target as HTMLInputElement).checked : value
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.key.trim() || !formData.title.trim()) {
      toast.error('Vui lòng điền đủ Key và Tiêu đề');
      return;
    }

    setIsSubmitting(true);
    try {
      if (isEditing) {
        const response = await apiClient.request(`/curated-lists/${list.id}`, {
          method: 'PATCH',
          body: JSON.stringify(formData),
        });
        if (response.success) {
          toast.success('Cập nhật thành công');
          onSuccess();
        } else {
          toast.error('Lỗi: ' + response.error);
        }
      } else {
        const response = await apiClient.request('/curated-lists', {
          method: 'POST',
          body: JSON.stringify(formData),
        });
        if (response.success) {
          toast.success('Thêm thành công');
          onSuccess();
        } else {
          toast.error('Lỗi: ' + response.error);
        }
      }
    } catch (error) {
      toast.error('Lỗi kết nối');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
        <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm" 
        />
        
        <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="relative w-full max-w-xl bg-[#121214] border border-white/5 rounded-3xl shadow-2xl overflow-hidden glassmorphism"
        >
          <div className="flex items-center justify-between px-8 py-6 border-b border-white/5 bg-white/[0.02]">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-[#e50914]/10 rounded-xl">
                <Sparkles className="w-5 h-5 text-[#e50914]" />
              </div>
              <h2 className="text-xl font-bold text-white">
                {isEditing ? 'Sửa danh sách' : 'Tạo danh sách mới'}
              </h2>
            </div>
            <button onClick={onClose} className="p-2 text-zinc-500 hover:text-white rounded-full transition-all">
              <X className="w-6 h-6" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="p-8 space-y-5">
            <div className="space-y-2">
              <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider px-1">Mã danh sách (Key)</label>
              <input
                name="key"
                value={formData.key}
                onChange={handleChange}
                disabled={isEditing}
                className="w-full bg-white/5 border border-white/5 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-1 focus:ring-[#e50914]/50 disabled:opacity-50 font-mono"
                placeholder="VD: ACTION_MOVIES"
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider px-1">Tiêu đề hiển thị</label>
              <input
                name="title"
                value={formData.title}
                onChange={handleChange}
                className="w-full bg-white/5 border border-white/5 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-1 focus:ring-[#e50914]/50"
                placeholder="VD: Phim Hành Động Đặc Sắc"
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider px-1">Kiểu hiển thị (Layout)</label>
              <select
                name="layoutType"
                value={formData.layoutType}
                onChange={handleChange}
                className="w-full bg-[#1c1c1f] border border-white/5 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-1 focus:ring-[#e50914]/50 appearance-none"
              >
                <option value="POSTER_ROW">Phim Poster (Dọc)</option>
                <option value="BACKDROP_ROW">Phim Backdrop (Ngang - Cinema)</option>
                <option value="TOP_10">Top 10 Phim (Xếp hạng)</option>
                <option value="UPCOMING">Phim sắp chiếu (Ngang - Landscape)</option>
                <option value="ANIME">Anime Showcase (Đặc biệt)</option>
                <option value="COUNTRY_ROW">Phim theo quốc gia (Tự động API)</option>
                <option value="WIDE_CARD">Phim Series/Hoạt hình (Wide - Overlay)</option>
                <option value="HERO_BANNER">Banner quảng cáo lớn</option>
              </select>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider px-1">Mô tả</label>
              <textarea
                name="description"
                value={formData.description}
                onChange={handleChange}
                className="w-full bg-white/5 border border-white/5 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-1 focus:ring-[#e50914]/50 min-h-[100px] resize-none"
                placeholder="Ghi chú về danh sách này..."
              />
            </div>

            <label className="flex items-center gap-3 p-3 bg-white/[0.02] border border-white/5 rounded-2xl cursor-pointer hover:bg-white/5 transition-all group">
              <input
                type="checkbox"
                name="isActive"
                checked={formData.isActive}
                onChange={handleChange}
                className="w-4 h-4 accent-[#e50914]"
              />
              <span className="text-sm font-medium text-zinc-400 group-hover:text-white transition-colors">Công khai trên trang chủ</span>
            </label>

            <div className="flex items-center justify-end gap-3 pt-4">
              <button
                type="button"
                onClick={onClose}
                className="px-6 py-2.5 bg-white/5 hover:bg-white/10 text-zinc-400 font-bold text-sm rounded-xl transition-all"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="flex items-center gap-2 px-8 py-2.5 bg-[#e50914] text-white font-bold text-sm rounded-xl transition-all shadow-lg active:scale-[0.98] disabled:opacity-50"
              >
                {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                <span>{isEditing ? 'Cập nhật' : 'Tạo danh sách'}</span>
              </button>
            </div>
          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
