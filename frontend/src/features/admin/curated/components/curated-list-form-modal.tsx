'use client';

import React, { useState, useEffect } from 'react';
import { Save, Loader2 } from 'lucide-react';
import { apiClient } from '@/shared/lib/api';
import { toast } from 'sonner';
import { AdminModal } from '@/features/admin/components/admin-ui';
import { Button } from '@/features/admin/ui/button';
import { Field, FieldContent, FieldDescription, FieldGroup, FieldLabel } from '@/features/admin/ui/field';
import { Input } from '@/features/admin/ui/input';
import { Textarea } from '@/features/admin/ui/textarea';
import { Switch } from '@/features/admin/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/features/admin/ui/select';

const LAYOUT_OPTIONS = [
  { value: 'POSTER_ROW', label: 'Hàng poster dọc' },
  { value: 'BACKDROP_ROW', label: 'Hàng backdrop ngang' },
  { value: 'TOP_10', label: 'Top 10 xếp hạng' },
  { value: 'UPCOMING', label: 'Phim sắp chiếu' },
  { value: 'ANIME', label: 'Anime nổi bật' },
  { value: 'COUNTRY_ROW', label: 'Phim theo quốc gia (tự động)' },
  { value: 'WIDE_CARD', label: 'Series và hoạt hình (thẻ rộng)' },
  { value: 'HERO_BANNER', label: 'Banner lớn' },
];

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
      description="Mỗi mục là một hàng phim trên trang chủ."
      footer={
        <>
          <Button type="button" variant="outline" onClick={onClose}>
            Hủy
          </Button>
          <Button type="submit" form="curated-list-form" disabled={isSubmitting}>
            {isSubmitting ? <Loader2 className="animate-spin" /> : <Save />}
            {isEditing ? 'Lưu thay đổi' : 'Tạo mục'}
          </Button>
        </>
      }
    >
      <form id="curated-list-form" onSubmit={handleSubmit}>
        <FieldGroup className="gap-5">
          <Field>
            <FieldLabel htmlFor="curated-list-key">Mã mục (key)</FieldLabel>
            <Input
              id="curated-list-key"
              name="key"
              value={formData.key}
              onChange={handleChange}
              disabled={isEditing}
              className="font-admin-mono"
              placeholder="ACTION_MOVIES"
            />
            {isEditing && <FieldDescription>Không đổi được mã sau khi tạo.</FieldDescription>}
          </Field>

          <Field>
            <FieldLabel htmlFor="curated-list-title">Tiêu đề hiển thị</FieldLabel>
            <Input
              id="curated-list-title"
              name="title"
              value={formData.title}
              onChange={handleChange}
              placeholder="Phim hành động đặc sắc"
            />
          </Field>

          <Field>
            <FieldLabel>Kiểu hiển thị</FieldLabel>
            <Select
              items={LAYOUT_OPTIONS}
              value={formData.layoutType}
              onValueChange={(value) => value && setFormData(prev => ({ ...prev, layoutType: value as string }))}
            >
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {LAYOUT_OPTIONS.map(option => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>

          <Field>
            <FieldLabel htmlFor="curated-list-description">Mô tả</FieldLabel>
            <Textarea
              id="curated-list-description"
              name="description"
              value={formData.description}
              onChange={handleChange}
              className="min-h-24"
              placeholder="Ghi chú nội bộ cho mục này"
            />
          </Field>

          <Field orientation="horizontal" className="rounded-lg border p-4">
            <FieldContent>
              <FieldLabel htmlFor="curated-list-active">Hiện trên trang chủ</FieldLabel>
              <FieldDescription>Tắt để ẩn mục mà không xóa.</FieldDescription>
            </FieldContent>
            <Switch
              id="curated-list-active"
              checked={formData.isActive}
              onCheckedChange={(checked) => setFormData(prev => ({ ...prev, isActive: checked }))}
            />
          </Field>
        </FieldGroup>
      </form>
    </AdminModal>
  );
}
