'use client';

import React from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical, Plus, Edit2, Trash2, Layout } from 'lucide-react';
import Link from 'next/link';
import { ReviewSection } from '../../api/review-section.service';
import { cn } from '@/shared/lib/utils';
import { adminButton, adminSurface } from '@/features/admin/components/admin-ui';

interface SortableSectionCardProps {
  section: ReviewSection;
  onEdit: (section: ReviewSection) => void;
  onDelete: (id: string) => void;
  categorySlug: string;
}

export function SortableSectionCard({ section, onEdit, onDelete, categorySlug }: SortableSectionCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging
  } = useSortable({ id: section.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
    zIndex: isDragging ? 10 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(adminSurface.panel, 'overflow-hidden', isDragging && 'border-admin-secondary/40')}
    >
      <div className="h-14 px-3 flex items-center justify-between gap-3 border-b border-admin-line">
        <div className="flex items-center gap-2 min-w-0">
          <button
            {...attributes}
            {...listeners}
            className={cn(adminButton.icon, 'w-8 h-8 cursor-grab active:cursor-grabbing')}
            aria-label="Kéo để sắp xếp"
          >
            <GripVertical className="w-4 h-4" strokeWidth={1.5} />
          </button>

          <h3 className="text-sm font-medium text-admin-text truncate">{section.name}</h3>
          <span className="shrink-0 inline-flex items-center gap-1.5 h-6 px-2 rounded-md bg-admin-raised border border-admin-line text-xs text-admin-secondary">
            <Layout className="w-3.5 h-3.5 text-admin-muted" strokeWidth={1.5} />
            {LAYOUT_LABELS[section.layoutType] || section.layoutType}
          </span>
          {section.backgroundColor && (
            <span
              className="shrink-0 w-3 h-3 rounded-full border border-admin-line"
              style={{ backgroundColor: section.backgroundColor }}
              title={`Màu nền: ${section.backgroundColor}`}
            />
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <Link
            href={`/admin/reviews/new?sectionId=${section.id}&categorySlug=${categorySlug}`}
            className={cn(adminButton.ghost, adminButton.sm)}
          >
            <Plus className="w-4 h-4" strokeWidth={1.5} />
            Thêm bài
          </Link>
          <button onClick={() => onEdit(section)} className={cn(adminButton.icon, 'w-8 h-8')} aria-label="Sửa section">
            <Edit2 className="w-4 h-4" strokeWidth={1.5} />
          </button>
          <button
            onClick={() => onDelete(section.id)}
            className={cn(adminButton.icon, 'w-8 h-8 hover:text-admin-negative')}
            aria-label="Xóa section"
          >
            <Trash2 className="w-4 h-4" strokeWidth={1.5} />
          </button>
        </div>
      </div>

      <div className="p-3">
        {section.posts && section.posts.length > 0 ? (
          <ul className="space-y-1">
            {section.posts.map((post: any) => (
              <li
                key={post.id}
                className="h-11 flex items-center justify-between gap-3 px-2 rounded-lg hover:bg-admin-raised transition-colors duration-150 ease-admin"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-12 h-7 rounded-md bg-admin-raised overflow-hidden shrink-0">
                    {post.thumbnail && <img src={post.thumbnail} className="w-full h-full object-cover" alt="" />}
                  </div>
                  <span className="text-sm text-admin-secondary truncate">{post.title}</span>
                </div>
                <Link
                  href={`/admin/reviews/${post.slug}/edit`}
                  className="shrink-0 text-sm text-admin-muted hover:text-admin-text transition-colors duration-150 ease-admin"
                >
                  Sửa
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="py-6 text-center text-sm text-admin-muted">Section chưa có bài nào</p>
        )}
      </div>
    </div>
  );
}

const LAYOUT_LABELS: Record<string, string> = {
  SPOTLIGHT: 'Spotlight',
  SIDEBAR_LIST: 'Danh sách bên',
  GRID: 'Lưới',
  COUNTDOWN: 'Đếm ngược',
};
