'use client';

import React, { useState, useEffect, useRef } from 'react';
import { skipIntroService } from '@/features/skip-intro/api';
import { apiClient } from '@/shared/lib/api';
import { toast } from 'sonner';
import { ThumbsUp, ThumbsDown, Plus, Loader2, Trash2, Edit3, Search, Check, Copy, ChevronDown, ArrowRight, MoreHorizontal } from 'lucide-react';
import { cn } from '@/shared/lib/utils';
import {
  AdminEmpty,
  AdminModal,
  AdminPageHeader,
  StatusLabel,
  type AdminTone,
} from '@/features/admin/components/admin-ui';
import { Button } from '@/features/admin/ui/button';
import { Card, CardContent } from '@/features/admin/ui/card';
import { Field, FieldDescription, FieldGroup, FieldLabel } from '@/features/admin/ui/field';
import { Input } from '@/features/admin/ui/input';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/features/admin/ui/input-group';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/features/admin/ui/select';
import { Tabs, TabsList, TabsTrigger } from '@/features/admin/ui/tabs';
import { Badge } from '@/features/admin/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/features/admin/ui/dropdown-menu';

const SORT_ITEMS = [
  { value: 'desc', label: 'Tên Z–A, tập giảm dần' },
  { value: 'asc', label: 'Tên A–Z, tập tăng dần' },
];

const FILTER_LABELS: Record<string, string> = {
  ALL: 'Tất cả',
  PENDING: 'Chờ duyệt',
  APPROVED: 'Đã duyệt',
  REJECTED: 'Từ chối',
};

interface SkipIntroItem {
  id: string;
  movieId: string;
  movieTitle: string | null;
  moviePoster: string | null;
  episodeNumber: number | null;
  introStart: number;
  introEnd: number;
  status: string;
  voteCount: number;
  upvotes: number;
  downvotes: number;
  createdAt: string;
  contributor: { id: string; name: string; email: string } | null;
}

export default function SkipIntroAdminPage() {
  const [items, setItems] = useState<SkipIntroItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>('PENDING');

  const [showForm, setShowForm] = useState(false);
  const [editingItem, setEditingItem] = useState<SkipIntroItem | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [selectedMovie, setSelectedMovie] = useState<any>(null);
  const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const [formEpisode, setFormEpisode] = useState('');
  const [formIntroStart, setFormIntroStart] = useState('');
  const [formIntroEnd, setFormIntroEnd] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const [searchQueryList, setSearchQueryList] = useState('');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [expandedMovies, setExpandedMovies] = useState<Record<string, boolean>>({});

  const toggleMovieExpand = (movieId: string) => {
    setExpandedMovies(prev => ({
      ...prev,
      [movieId]: !prev[movieId]
    }));
  };

  // Client side filtering, grouping by movie, and sorting
  const processedGroups = React.useMemo(() => {
    let filtered = items;
    if (searchQueryList.trim()) {
      const query = searchQueryList.toLowerCase();
      filtered = items.filter(item => 
        (item.movieTitle || '').toLowerCase().includes(query) ||
        item.movieId.toLowerCase().includes(query)
      );
    }

    const groupsMap: Record<string, {
      movieId: string;
      movieTitle: string | null;
      moviePoster: string | null;
      intros: SkipIntroItem[];
    }> = {};

    filtered.forEach(item => {
      if (!groupsMap[item.movieId]) {
        groupsMap[item.movieId] = {
          movieId: item.movieId,
          movieTitle: item.movieTitle,
          moviePoster: item.moviePoster,
          intros: []
        };
      }
      groupsMap[item.movieId].intros.push(item);
    });

    const groupsList = Object.values(groupsMap);

    // Sort movies by title
    groupsList.sort((a, b) => {
      const titleA = a.movieTitle || '';
      const titleB = b.movieTitle || '';
      return sortOrder === 'asc' 
        ? titleA.localeCompare(titleB, 'vi') 
        : titleB.localeCompare(titleA, 'vi');
    });

    // Sort intros inside each group by episodeNumber
    groupsList.forEach(group => {
      group.intros.sort((a, b) => {
        const epA = a.episodeNumber ?? 0;
        const epB = b.episodeNumber ?? 0;
        return sortOrder === 'asc' ? epA - epB : epB - epA;
      });
    });

    return groupsList;
  }, [items, searchQueryList, sortOrder]);

  useEffect(() => { fetchItems(); }, [statusFilter]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const fetchItems = async () => {
    setIsLoading(true);
    try {
      const res = await skipIntroService.adminList({ status: statusFilter === 'ALL' ? undefined : statusFilter });
      if (res?.success && res.data) setItems(res.data as any);
    } catch { toast.error('Không thể tải dữ liệu'); }
    finally { setIsLoading(false); }
  };

  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    const query = e.target.value;
    setSearchQuery(query);
    setShowDropdown(true);

    if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
    if (!query.trim()) { setSearchResults([]); return; }

    setIsSearching(true);
    searchTimeoutRef.current = setTimeout(async () => {
      try {
        const { data } = await apiClient.get<{ items?: any[] }>(`/movies/search/local?q=${encodeURIComponent(query)}&limit=10`);
        setSearchResults(data?.items || []);
      } catch {} finally { setIsSearching(false); }
    }, 500);
  };

  const selectMovie = (movie: any) => {
    setSelectedMovie(movie);
    setSearchQuery(movie.title);
    setShowDropdown(false);
  };

  const handleApprove = async (id: string) => {
    const res = await skipIntroService.approve(id);
    if (res.success) { toast.success('Đã duyệt'); fetchItems(); }
    else toast.error(res.error || 'Lỗi');
  };

  const handleReject = async (id: string) => {
    const res = await skipIntroService.reject(id);
    if (res.success) { toast.success('Đã từ chối'); fetchItems(); }
    else toast.error(res.error || 'Lỗi');
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Xóa đóng góp này?')) return;
    const res = await skipIntroService.delete(id);
    if (res.success) { toast.success('Đã xóa'); fetchItems(); }
    else toast.error(res.error || 'Lỗi');
  };

  const handleDuplicate = async (item: SkipIntroItem) => {
    const episodesStr = prompt(
      `Sao chép thời gian Intro (${formatDuration(item.introStart)} - ${formatDuration(item.introEnd)}) của phim "${item.movieTitle || 'này'}" sang các tập khác.\n\nNhập số tập phim muốn sao chép (phân tách bằng dấu phẩy, ví dụ: 2, 3, 4, 5):`,
      item.episodeNumber ? (item.episodeNumber + 1).toString() : ''
    );
    
    if (episodesStr === null) return; // Cancelled
    
    const episodeNumbers = episodesStr
      .split(',')
      .map(s => parseInt(s.trim(), 10))
      .filter(n => !isNaN(n));
      
    if (episodeNumbers.length === 0) {
      toast.error('Vui lòng nhập danh sách số tập phim hợp lệ');
      return;
    }
    
    try {
      const res = await skipIntroService.duplicate(item.id, { episodeNumbers });
      if (res.success) {
        toast.success(`Đã sao chép thành công sang ${episodeNumbers.length} tập phim`);
        fetchItems();
      } else {
        toast.error(res.error || 'Lỗi khi sao chép');
      }
    } catch {
      toast.error('Có lỗi xảy ra khi gọi API');
    }
  };

  const openAddForm = () => {
    setEditingItem(null);
    setSelectedMovie(null);
    setSearchQuery('');
    setFormEpisode('');
    setFormIntroStart('');
    setFormIntroEnd('');
    setShowForm(true);
  };

  const openEditForm = (item: SkipIntroItem) => {
    setEditingItem(item);
    setSelectedMovie({ id: item.movieId, title: item.movieTitle || item.movieId, posterUrl: item.moviePoster });
    setSearchQuery(item.movieTitle || item.movieId);
    setFormEpisode(item.episodeNumber?.toString() || '');
    setFormIntroStart(item.introStart.toString());
    setFormIntroEnd(item.introEnd.toString());
    setShowForm(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMovie || !formIntroStart || !formIntroEnd) {
      toast.error('Vui lòng chọn phim và điền thông tin');
      return;
    }
    const start = parseFloat(formIntroStart);
    const end = parseFloat(formIntroEnd);
    if (start >= end) { toast.error('introStart phải nhỏ hơn introEnd'); return; }

    setIsSaving(true);
    try {
      const res = await skipIntroService.upsert({
        id: editingItem?.id,
        movieId: selectedMovie.id,
        episodeNumber: formEpisode ? parseInt(formEpisode) : undefined,
        introStart: start,
        introEnd: end,
      });
      if (res.success) {
        toast.success(editingItem ? 'Đã cập nhật' : 'Đã tạo');
        setShowForm(false);
        fetchItems();
      } else toast.error(res.error || 'Lỗi');
    } catch { toast.error('Lỗi khi lưu'); }
    finally { setIsSaving(false); }
  };

  const filters = ['ALL', 'PENDING', 'APPROVED', 'REJECTED'];
  const formatDuration = (s: number) => {
    const m = Math.floor(s / 60);
    const sec = Math.floor(s % 60);
    return m > 0 ? `${m}p${sec}s` : `${sec}s`;
  };

  return (
    <div className="space-y-6 pb-10">
      <AdminPageHeader
        title="Skip intro"
        description="Duyệt thời điểm mở đầu phim do người dùng gửi lên."
        actions={
          <Button onClick={openAddForm}>
            <Plus /> Thêm skip intro
          </Button>
        }
      />

      <Card size="sm">
        <CardContent className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
          <Tabs value={statusFilter} onValueChange={(value) => setStatusFilter(value as string)}>
            <TabsList>
              {filters.map(f => (
                <TabsTrigger key={f} value={f}>
                  {FILTER_LABELS[f]}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>

          <div className="flex items-center gap-2">
            <InputGroup className="w-48 md:w-60">
              <InputGroupAddon>
                <Search />
              </InputGroupAddon>
              <InputGroupInput
                type="text"
                value={searchQueryList}
                onChange={e => setSearchQueryList(e.target.value)}
                placeholder="Tìm phim"
                aria-label="Tìm phim"
              />
            </InputGroup>

            <Select
              items={SORT_ITEMS}
              value={sortOrder}
              onValueChange={(value) => setSortOrder(value as 'asc' | 'desc')}
            >
              <SelectTrigger aria-label="Sắp xếp">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {SORT_ITEMS.map(item => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {isLoading ? (
        <div className="flex items-center justify-center gap-2 py-20 text-sm text-ad-muted-foreground">
          <Loader2 className="size-4 animate-spin" /> Đang tải
        </div>
      ) : processedGroups.length === 0 ? (
        <AdminEmpty
          title="Không có đóng góp nào khớp bộ lọc"
          description="Người dùng gửi đóng góp từ trang xem phim."
        />
      ) : (
        <div className="space-y-3">
          {processedGroups.map(group => (
            <Card key={group.movieId} className="gap-0 py-0">
              {/* Group Header (Movie info) */}
              <button
                type="button"
                onClick={() => toggleMovieExpand(group.movieId)}
                aria-expanded={!!expandedMovies[group.movieId]}
                className="flex w-full items-center gap-4 px-4 py-3 text-left transition-colors select-none hover:bg-ad-muted/50 focus-visible:ring-3 focus-visible:ring-ad-ring/50 focus-visible:outline-none focus-visible:ring-inset"
              >
                {group.moviePoster ? (
                  <img src={group.moviePoster} alt="" className="h-12 w-9 flex-shrink-0 rounded-md bg-ad-muted object-cover ring-1 ring-ad-foreground/10" />
                ) : (
                  <div className="h-12 w-9 flex-shrink-0 rounded-md bg-ad-muted ring-1 ring-ad-foreground/10" />
                )}
                <div className="min-w-0">
                  <h3 className="truncate text-sm font-medium text-ad-foreground">
                    {group.movieTitle || 'Không rõ tên phim'}
                  </h3>
                  <p className="mt-1 truncate font-admin-mono text-xs text-ad-muted-foreground">{group.movieId}</p>
                </div>
                <div className="ml-auto flex items-center gap-3 text-ad-muted-foreground">
                  <Badge variant="secondary" className="font-normal">
                    <span className="font-admin-mono tabular-nums">{group.intros.length}</span> đóng góp
                  </Badge>
                  <ChevronDown
                    className={cn('size-4 transition-transform duration-200', expandedMovies[group.movieId] && 'rotate-180')}
                  />
                </div>
              </button>

              {/* Group Intros list */}
              {expandedMovies[group.movieId] && (
                <div className="divide-y border-t">
                  {group.intros.map((item) => (
                    <div key={item.id} className="flex flex-col justify-between gap-4 px-4 py-4 md:flex-row md:items-center">
                      <div className="min-w-0 flex-1 space-y-3">
                        <div className="flex items-center gap-3">
                          <StatusBadge status={item.status} />
                          <span className="text-xs text-ad-muted-foreground">
                            {item.episodeNumber ? (
                              <>Tập <span className="font-admin-mono tabular-nums">{item.episodeNumber}</span></>
                            ) : 'Phim lẻ'}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-end gap-x-6 gap-y-2">
                          <div>
                            <span className="mb-1 block text-xs text-ad-muted-foreground">Bắt đầu</span>
                            <span className="font-admin-mono text-lg leading-none tabular-nums text-ad-foreground">{toTimecode(item.introStart)}</span>
                          </div>
                          <ArrowRight className="mb-0.5 size-4 text-ad-muted-foreground" />
                          <div>
                            <span className="mb-1 block text-xs text-ad-muted-foreground">Kết thúc</span>
                            <span className="font-admin-mono text-lg leading-none tabular-nums text-ad-foreground">{toTimecode(item.introEnd)}</span>
                          </div>
                          <div className="border-l pl-6">
                            <span className="mb-1 block text-xs text-ad-muted-foreground">Độ dài</span>
                            <span className="font-admin-mono text-lg leading-none tabular-nums text-ad-muted-foreground">{(item.introEnd - item.introStart).toFixed(1)}s</span>
                          </div>
                        </div>

                        {/* Position of the intro inside the first 5 minutes */}
                        <div className="h-1.5 w-full max-w-xl overflow-hidden rounded-full bg-ad-muted" aria-hidden>
                          <div className="h-full rounded-full bg-ad-primary" style={{
                            width: `${Math.min((item.introEnd - item.introStart) / 300 * 100, 100)}%`,
                            marginLeft: `${Math.min(item.introStart / 300 * 100, 90)}%`
                          }} />
                        </div>

                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ad-muted-foreground">
                          <span className="inline-flex items-center gap-1.5"><ThumbsUp className="size-3.5" /><span className="font-admin-mono tabular-nums">{item.upvotes}</span></span>
                          <span className="inline-flex items-center gap-1.5"><ThumbsDown className="size-3.5" /><span className="font-admin-mono tabular-nums">{item.downvotes}</span></span>
                          <span className="font-admin-mono tabular-nums">{new Date(item.createdAt).toLocaleDateString('vi-VN')}</span>
                          {item.contributor && <span>gửi bởi <span className="text-ad-foreground">{item.contributor.name || item.contributor.email}</span></span>}
                        </div>
                      </div>

                      <div className="flex flex-shrink-0 items-center gap-1 self-start md:self-center">
                        {item.status === 'PENDING' && (
                          <>
                            <Button variant="outline" size="sm" onClick={() => handleApprove(item.id)}>
                              <Check /> Duyệt
                            </Button>
                            <Button variant="ghost" size="sm" onClick={() => handleReject(item.id)} className="mr-1">
                              Từ chối
                            </Button>
                          </>
                        )}
                        <DropdownMenu>
                          <DropdownMenuTrigger render={<Button variant="ghost" size="icon" aria-label="Thao tác khác" />}>
                            <MoreHorizontal />
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-52">
                            <DropdownMenuGroup>
                              <DropdownMenuItem onClick={() => openEditForm(item)}>
                                <Edit3 /> Sửa
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => handleDuplicate(item)}>
                                <Copy /> Sao chép sang tập khác
                              </DropdownMenuItem>
                            </DropdownMenuGroup>
                            <DropdownMenuSeparator />
                            <DropdownMenuGroup>
                              <DropdownMenuItem variant="destructive" onClick={() => handleDelete(item.id)}>
                                <Trash2 /> Xoá
                              </DropdownMenuItem>
                            </DropdownMenuGroup>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          ))}
        </div>
      )}

      <AdminModal
        open={showForm}
        onClose={() => setShowForm(false)}
        size="sm"
        title={editingItem ? 'Sửa skip intro' : 'Thêm skip intro'}
        footer={
          <>
            <Button type="button" variant="outline" onClick={() => setShowForm(false)}>
              Huỷ
            </Button>
            <Button type="submit" form="skip-intro-form" disabled={isSaving || !selectedMovie}>
              {isSaving && <Loader2 className="animate-spin" />}
              {editingItem ? 'Lưu thay đổi' : 'Tạo'}
            </Button>
          </>
        }
      >
        <form id="skip-intro-form" onSubmit={handleSave}>
          <FieldGroup className="gap-4">
            <Field className="relative" ref={dropdownRef}>
              <FieldLabel htmlFor="skip-intro-movie">Phim</FieldLabel>
              <InputGroup>
                <InputGroupAddon>
                  <Search />
                </InputGroupAddon>
                <InputGroupInput id="skip-intro-movie" type="text" value={searchQuery} onChange={handleSearch} onFocus={() => setShowDropdown(true)}
                  placeholder="Nhập tên phim" />
                {isSearching && (
                  <InputGroupAddon align="inline-end">
                    <Loader2 className="animate-spin" />
                  </InputGroupAddon>
                )}
              </InputGroup>
              {showDropdown && searchQuery.length > 0 && (
                <div className="custom-scrollbar absolute top-full z-10 mt-2 max-h-60 w-full overflow-y-auto rounded-lg bg-ad-popover p-1 text-ad-popover-foreground shadow-md ring-1 ring-ad-foreground/10">
                  {searchResults.length === 0 && !isSearching ? (
                    <div className="px-3 py-4 text-center text-sm text-ad-muted-foreground">Không tìm thấy phim nào</div>
                  ) : (
                    searchResults.map(movie => (
                      <div key={movie.id} onClick={() => selectMovie(movie)}
                        className="flex cursor-pointer items-center gap-3 rounded-md p-2 transition-colors hover:bg-ad-accent">
                        <img src={movie.posterUrl} alt={movie.title} className="h-12 w-9 rounded-md bg-ad-muted object-cover ring-1 ring-ad-foreground/10" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm text-ad-foreground">{movie.title}</p>
                          <p className="truncate text-xs text-ad-muted-foreground">{movie.originalTitle || movie.title}</p>
                        </div>
                        {selectedMovie?.id === movie.id && <Check className="size-4 flex-shrink-0 text-emerald-400" />}
                      </div>
                    ))
                  )}
                </div>
              )}
            </Field>

            <Field>
              <FieldLabel htmlFor="skip-intro-episode">Tập phim</FieldLabel>
              <Input id="skip-intro-episode" value={formEpisode} onChange={e => setFormEpisode(e.target.value)} placeholder="Để trống nếu là phim lẻ"
                className="font-admin-mono tabular-nums" />
            </Field>
            <div className="grid grid-cols-2 gap-4">
              <Field>
                <FieldLabel htmlFor="skip-intro-start">Bắt đầu (giây)</FieldLabel>
                <Input id="skip-intro-start" type="number" step="0.1" value={formIntroStart} onChange={e => setFormIntroStart(e.target.value)} required
                  className="font-admin-mono tabular-nums" />
              </Field>
              <Field>
                <FieldLabel htmlFor="skip-intro-end">Kết thúc (giây)</FieldLabel>
                <Input id="skip-intro-end" type="number" step="0.1" value={formIntroEnd} onChange={e => setFormIntroEnd(e.target.value)} required
                  className="font-admin-mono tabular-nums" />
              </Field>
            </div>
            {formIntroStart && formIntroEnd && (
              <FieldDescription className="font-admin-mono tabular-nums">
                {toTimecode(Number(formIntroStart))} – {toTimecode(Number(formIntroEnd))}
              </FieldDescription>
            )}

            {selectedMovie && (
              <div className="flex items-center gap-3 rounded-lg border p-3">
                {selectedMovie.posterUrl && (
                  <img src={selectedMovie.posterUrl} alt="" className="h-11 w-8 rounded-md bg-ad-muted object-cover" />
                )}
                <div className="min-w-0">
                  <p className="truncate text-sm text-ad-foreground">{selectedMovie.title}</p>
                  <p className="truncate font-admin-mono text-xs text-ad-muted-foreground">{selectedMovie.id}</p>
                </div>
              </div>
            )}
          </FieldGroup>
        </form>
      </AdminModal>
    </div>
  );
}

/** Seconds as a timecode, e.g. 92.4 to 01:32. */
function toTimecode(seconds: number) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function StatusBadge({ status }: { status: string }) {
  const tones: Record<string, AdminTone> = {
    PENDING: 'running',
    APPROVED: 'positive',
    REJECTED: 'neutral',
  };
  const labels: Record<string, string> = {
    PENDING: 'Chờ duyệt',
    APPROVED: 'Đã duyệt',
    REJECTED: 'Từ chối',
  };
  return <StatusLabel tone={tones[status] || 'neutral'}>{labels[status] || status}</StatusLabel>;
}
