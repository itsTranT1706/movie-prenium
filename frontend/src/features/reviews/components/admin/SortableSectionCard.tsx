'use client';

import React from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical, Plus, Edit2, Trash2, Layout } from 'lucide-react';
import Link from 'next/link';
import { ReviewSection } from '../../api/review-section.service';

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
      className="bg-[#111] border border-white/10 rounded-xl overflow-hidden mb-4 group"
    >
      <div className="p-4 flex items-center justify-between border-b border-white/5 bg-white/[0.02]">
        <div className="flex items-center gap-3">
          <button
            {...attributes}
            {...listeners}
            className="p-1 hover:bg-white/5 rounded cursor-grab active:cursor-grabbing text-white/20 hover:text-white/60"
          >
            <GripVertical className="w-4 h-4" />
          </button>
          
          <div className="flex items-center gap-2">
            <h3 className="font-black uppercase tracking-tighter text-sm">{section.name}</h3>
            <span className="px-2 py-0.5 bg-[#004d37]/30 text-[#00c28b] rounded-[4px] text-[9px] font-black uppercase tracking-widest flex items-center gap-1">
              <Layout className="w-2.5 h-2.5" />
              {section.layoutType}
            </span>
            {section.backgroundColor && (
              <div 
                className="w-3 h-3 rounded-full border border-white/20" 
                style={{ backgroundColor: section.backgroundColor }}
                title={`Màu nền: ${section.backgroundColor}`}
              />
            )}
          </div>
        </div>

        <div className="flex items-center gap-1">
          <Link
            href={`/admin/reviews/new?sectionId=${section.id}&categorySlug=${categorySlug}`}
            className="p-2 hover:bg-[#00c28b]/10 text-white/40 hover:text-[#00c28b] rounded-md transition-all flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest"
          >
            <Plus className="w-3.5 h-3.5" />
            Thêm bài
          </Link>
          <button
            onClick={() => onEdit(section)}
            className="p-2 hover:bg-white/5 text-white/40 hover:text-white rounded-md transition-all"
          >
            <Edit2 className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => onDelete(section.id)}
            className="p-2 hover:bg-red-500/10 text-white/40 hover:text-red-500 rounded-md transition-all"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="p-4 bg-black/20">
        {section.posts && section.posts.length > 0 ? (
          <div className="space-y-2">
            {section.posts.map((post: any) => (
              <div key={post.id} className="flex items-center justify-between py-2 px-3 bg-white/[0.02] border border-white/5 rounded-lg group/item">
                <div className="flex items-center gap-3 overflow-hidden">
                  <div className="w-10 h-6 rounded bg-white/5 overflow-hidden flex-shrink-0">
                    {post.thumbnail && <img src={post.thumbnail} className="w-full h-full object-cover" alt="" />}
                  </div>
                  <span className="text-xs font-bold truncate text-white/60 group-hover/item:text-white transition-colors">
                    {post.title}
                  </span>
                </div>
                <Link 
                  href={`/admin/reviews/${post.slug}/edit`}
                  className="text-[10px] font-black uppercase tracking-widest text-white/20 hover:text-[#00c28b] transition-colors"
                >
                  Sửa
                </Link>
              </div>
            ))}
          </div>
        ) : (
          <div className="py-8 text-center border-2 border-dashed border-white/5 rounded-xl">
            <p className="text-[10px] font-black uppercase tracking-widest text-white/10">Trống rỗng như vũ trụ</p>
          </div>
        )}
      </div>
    </div>
  );
}
