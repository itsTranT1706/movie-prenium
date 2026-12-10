'use client';

import React from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical, Plus, Edit2, Trash2, Layout, EllipsisVertical } from 'lucide-react';
import Link from 'next/link';
import { ReviewSection } from '../../api/review-section.service';
import { cn } from '@/shared/lib/utils';
import { Badge } from '@/features/admin/ui/badge';
import { Button } from '@/features/admin/ui/button';
import { Card, CardContent } from '@/features/admin/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/features/admin/ui/dropdown-menu';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/features/admin/ui/tooltip';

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
    <Card
      ref={setNodeRef}
      style={style}
      className={cn('gap-0 py-0', isDragging && 'ring-ad-primary/40')}
    >
      <div className="flex h-14 items-center justify-between gap-3 border-b px-3">
        <div className="flex min-w-0 items-center gap-2">
          <Button
            {...attributes}
            {...listeners}
            variant="ghost"
            size="icon-sm"
            className="cursor-grab text-ad-muted-foreground active:cursor-grabbing"
            aria-label="Kéo để sắp xếp"
          >
            <GripVertical />
          </Button>

          <h3 className="truncate text-sm font-semibold text-ad-foreground">{section.name}</h3>
          <Badge variant="secondary" className="shrink-0 font-normal">
            <Layout />
            {LAYOUT_LABELS[section.layoutType] || section.layoutType}
          </Badge>
          {section.backgroundColor && (
            <Tooltip>
              <TooltipTrigger
                render={
                  <span
                    className="size-3 shrink-0 rounded-full border"
                    style={{ backgroundColor: section.backgroundColor }}
                  />
                }
              />
              <TooltipContent>Màu nền: {section.backgroundColor}</TooltipContent>
            </Tooltip>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <Button
            variant="ghost"
            size="sm"
            nativeButton={false}
            render={<Link href={`/admin/reviews/new?sectionId=${section.id}&categorySlug=${categorySlug}`} />}
          >
            <Plus />
            Thêm bài
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" aria-label="Thao tác section" />}>
              <EllipsisVertical />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-40">
              <DropdownMenuItem onClick={() => onEdit(section)}>
                <Edit2 />
                Sửa section
              </DropdownMenuItem>
              <DropdownMenuItem variant="destructive" onClick={() => onDelete(section.id)}>
                <Trash2 />
                Xóa section
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      <CardContent className="px-3 py-3">
        {section.posts && section.posts.length > 0 ? (
          <ul className="space-y-1">
            {section.posts.map((post: any) => (
              <li
                key={post.id}
                className="flex h-11 items-center justify-between gap-3 rounded-md px-2 transition-colors hover:bg-ad-muted/50"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div className="h-7 w-12 shrink-0 overflow-hidden rounded-sm bg-ad-muted">
                    {post.thumbnail && <img src={post.thumbnail} className="h-full w-full object-cover" alt="" />}
                  </div>
                  <span className="truncate text-sm text-ad-foreground">{post.title}</span>
                </div>
                <Button
                  variant="link"
                  size="sm"
                  nativeButton={false}
                  render={<Link href={`/admin/reviews/${post.slug}/edit`} />}
                  className="shrink-0 text-ad-muted-foreground hover:text-ad-foreground"
                >
                  Sửa
                </Button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="py-6 text-center text-sm text-ad-muted-foreground">Section chưa có bài nào</p>
        )}
      </CardContent>
    </Card>
  );
}

const LAYOUT_LABELS: Record<string, string> = {
  SPOTLIGHT: 'Spotlight',
  SIDEBAR_LIST: 'Danh sách bên',
  GRID: 'Lưới',
  COUNTDOWN: 'Đếm ngược',
};
