'use client';

import React, { useState, useEffect } from 'react';
import { Save, Loader2 } from 'lucide-react';
import { apiClient } from '@/shared/lib/api';
import { toast } from 'sonner';
import { cn } from '@/shared/lib/utils';
import { AdminModal, adminButton, adminField } from '@/features/admin/components/admin-ui';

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

  return (
    <AdminModal
      open={isOpen}
      onClose={onClose}
      title={isEditing ? 'Sửa mục' : 'Thêm mục trang chủ'}
      footer={
        <>
          <button type="button" onClick={onClose} className={adminButton.ghost}>
            Hủy
          </button>
          <button type="submit" form="curated-list-form" disabled={isSubmitting} className={adminButton.primary}>
            {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.5} /> : <Save className="w-4 h-4" strokeWidth={1.5} />}
            <span>{isEditing ? 'Lưu thay đổi' : 'Tạo mục'}</span>
          </button>
        </>
      }
    >
      <form id="curated-list-form" onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label className={adminField.label}>Mã mục (key)</label>
          <input
            name="key"
            value={formData.key}
            onChange={handleChange}
            disabled={isEditing}
            className={cn(adminField.input, 'font-admin-mono')}
            placeholder="ACTION_MOVIES"
          />
          {isEditing && <p className={adminField.hint}>Không đổi được mã sau khi tạo.</p>}
        </div>

        <div>
          <label className={adminField.label}>Tiêu đề hiển thị</label>
          <input
            name="title"
            value={formData.title}
            onChange={handleChange}
            className={adminField.input}
            placeholder="Phim hành động đặc sắc"
          />
        </div>

        <div>
          <label className={adminField.label}>Kiểu hiển thị</label>
          <select
            name="layoutType"
            value={formData.layoutType}
            onChange={handleChange}
            className={adminField.select}
          >
            <option value="POSTER_ROW">Hàng poster dọc</option>
            <option value="BACKDROP_ROW">Hàng backdrop ngang</option>
            <option value="TOP_10">Top 10 xếp hạng</option>
            <option value="UPCOMING">Phim sắp chiếu</option>
            <option value="ANIME">Anime nổi bật</option>
            <option value="COUNTRY_ROW">Phim theo quốc gia (tự động)</option>
            <option value="WIDE_CARD">Series và hoạt hình (thẻ rộng)</option>
            <option value="HERO_BANNER">Banner lớn</option>
          </select>
        </div>

        <div>
          <label className={adminField.label}>Mô tả</label>
          <textarea
            name="description"
            value={formData.description}
            onChange={handleChange}
            className={cn(adminField.textarea, 'min-h-[96px]')}
            placeholder="Ghi chú nội bộ cho mục này"
          />
        </div>

        <label className="flex items-center gap-3 cursor-pointer text-sm text-admin-secondary hover:text-admin-text transition-colors duration-150 ease-admin">
          <input
            type="checkbox"
            name="isActive"
            checked={formData.isActive}
            onChange={handleChange}
            className={adminField.checkbox}
          />
          <span>Hiện trên trang chủ</span>
        </label>
      </form>
    </AdminModal>
  );
}
