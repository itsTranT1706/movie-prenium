'use client';

import React, { useState, useEffect, useRef } from 'react';
import { skipIntroService } from '@/features/skip-intro/api';
import { apiClient } from '@/shared/lib/api';
import { toast } from 'sonner';
import { ThumbsUp, ThumbsDown, Plus, Loader2, Trash2, Edit3, Search, Check, Copy, ChevronDown, ArrowRight } from 'lucide-react';
import { cn } from '@/shared/lib/utils';
import {
  adminButton,
  adminField,
  AdminEmpty,
  AdminModal,
  AdminPageHeader,
  StatusLabel,
  type AdminTone,
} from '@/features/admin/components/admin-ui';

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
    <div className="space-y-8 pb-10">
      <AdminPageHeader
        title="Skip intro"
        description="Duyệt thời điểm mở đầu phim do người dùng gửi lên."
        actions={
          <button onClick={openAddForm} className={adminButton.primary}>
            <Plus className="w-4 h-4" strokeWidth={1.5} /> Thêm skip intro
          </button>
        }
      />

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="inline-flex items-center gap-0.5 p-0.5 bg-admin-card border border-admin-line rounded-lg w-fit" role="tablist">
          {filters.map(f => (
            <button key={f} onClick={() => setStatusFilter(f)}
              role="tab"
              aria-selected={statusFilter === f}
              className={cn(
                'h-8 px-3 text-sm rounded-md whitespace-nowrap transition-colors duration-150 ease-admin',
                statusFilter === f
                  ? 'bg-admin-raised text-admin-text shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]'
                  : 'text-admin-muted hover:text-admin-text'
              )}>
              {f === 'ALL' ? 'Tất cả' : f === 'PENDING' ? 'Chờ duyệt' : f === 'APPROVED' ? 'Đã duyệt' : 'Từ chối'}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <label className="relative">
            <span className="sr-only">Tìm phim</span>
            <input
              type="text"
              value={searchQueryList}
              onChange={e => setSearchQueryList(e.target.value)}
              placeholder="Tìm phim"
              className={cn(adminField.input, 'pl-9 w-48 md:w-60')}
            />
            <Search className="w-4 h-4 text-admin-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" strokeWidth={1.5} />
          </label>

          <select
            value={sortOrder}
            onChange={e => setSortOrder(e.target.value as 'asc' | 'desc')}
            className={cn(adminField.select, 'w-auto cursor-pointer')}
            aria-label="Sắp xếp"
          >
            <option value="desc">Tên Z–A, tập giảm dần</option>
            <option value="asc">Tên A–Z, tập tăng dần</option>
          </select>
        </div>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center gap-2 py-20 text-sm text-admin-muted">
          <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.5} /> Đang tải
        </div>
      ) : processedGroups.length === 0 ? (
        <AdminEmpty
          title="Không có đóng góp nào khớp bộ lọc"
          description="Người dùng gửi đóng góp từ trang xem phim."
        />
      ) : (
        <div className="space-y-3">
          {processedGroups.map(group => (
            <div
              key={group.movieId}
              className="border border-admin-line rounded-2xl bg-admin-card overflow-hidden"
            >
              {/* Group Header (Movie info) */}
              <button
                type="button"
                onClick={() => toggleMovieExpand(group.movieId)}
                aria-expanded={!!expandedMovies[group.movieId]}
                className="w-full px-4 py-3 flex items-center gap-4 text-left hover:bg-admin-raised/60 select-none transition-colors duration-150 ease-admin focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-admin-secondary"
              >
                {group.moviePoster ? (
                  <img src={group.moviePoster} alt="" className="w-9 h-12 object-cover rounded-md bg-admin-raised border border-admin-line flex-shrink-0" />
                ) : (
                  <div className="w-9 h-12 rounded-md bg-admin-raised border border-admin-line flex-shrink-0" />
                )}
                <div className="min-w-0">
                  <h3 className="text-sm font-medium text-admin-text truncate">
                    {group.movieTitle || 'Không rõ tên phim'}
                  </h3>
                  <p className="mt-1 text-xs text-admin-muted font-admin-mono truncate">{group.movieId}</p>
                </div>
                <div className="ml-auto flex items-center gap-3 text-admin-muted">
                  <span className="text-xs">
                    <span className="font-admin-mono tabular-nums">{group.intros.length}</span> đóng góp
                  </span>
                  <ChevronDown
                    className={cn('w-4 h-4 transition-transform duration-200 ease-admin', expandedMovies[group.movieId] && 'rotate-180')}
                    strokeWidth={1.5}
                  />
                </div>
              </button>

              {/* Group Intros list */}
              {expandedMovies[group.movieId] && (
                <div className="border-t border-admin-line divide-y divide-admin-line admin-fade-in">
                  {group.intros.map((item) => (
                    <div key={item.id} className="px-4 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <div className="flex-1 min-w-0 space-y-3">
                        <div className="flex items-center gap-3">
                          <StatusBadge status={item.status} />
                          <span className="text-xs text-admin-muted">
                            {item.episodeNumber ? (
                              <>Tập <span className="font-admin-mono tabular-nums">{item.episodeNumber}</span></>
                            ) : 'Phim lẻ'}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-end gap-x-6 gap-y-2">
                          <div>
                            <span className="block text-xs text-admin-muted mb-1">Bắt đầu</span>
                            <span className="font-admin-mono tabular-nums text-lg leading-none text-admin-text">{toTimecode(item.introStart)}</span>
                          </div>
                          <ArrowRight className="w-4 h-4 text-admin-muted mb-0.5" strokeWidth={1.5} />
                          <div>
                            <span className="block text-xs text-admin-muted mb-1">Kết thúc</span>
                            <span className="font-admin-mono tabular-nums text-lg leading-none text-admin-text">{toTimecode(item.introEnd)}</span>
                          </div>
                          <div className="border-l border-admin-line pl-6">
                            <span className="block text-xs text-admin-muted mb-1">Độ dài</span>
                            <span className="font-admin-mono tabular-nums text-lg leading-none text-admin-secondary">{(item.introEnd - item.introStart).toFixed(1)}s</span>
                          </div>
                        </div>

                        {/* Position of the intro inside the first 5 minutes */}
                        <div className="w-full max-w-xl h-1 rounded-full overflow-hidden bg-admin-raised" aria-hidden>
                          <div className="h-full bg-admin-secondary/60 rounded-full" style={{
                            width: `${Math.min((item.introEnd - item.introStart) / 300 * 100, 100)}%`,
                            marginLeft: `${Math.min(item.introStart / 300 * 100, 90)}%`
                          }} />
                        </div>

                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-admin-muted">
                          <span className="inline-flex items-center gap-1.5"><ThumbsUp className="w-3.5 h-3.5" strokeWidth={1.5} /><span className="font-admin-mono tabular-nums">{item.upvotes}</span></span>
                          <span className="inline-flex items-center gap-1.5"><ThumbsDown className="w-3.5 h-3.5" strokeWidth={1.5} /><span className="font-admin-mono tabular-nums">{item.downvotes}</span></span>
                          <span className="font-admin-mono tabular-nums">{new Date(item.createdAt).toLocaleDateString('vi-VN')}</span>
                          {item.contributor && <span>gửi bởi <span className="text-admin-secondary">{item.contributor.name || item.contributor.email}</span></span>}
                        </div>
                      </div>

                      <div className="flex items-center gap-1 flex-shrink-0 self-start md:self-center">
                        {item.status === 'PENDING' && (
                          <>
                            <button onClick={() => handleApprove(item.id)} className={cn(adminButton.secondary, adminButton.sm)}>
                              <Check className="w-4 h-4" strokeWidth={1.5} /> Duyệt
                            </button>
                            <button onClick={() => handleReject(item.id)} className={cn(adminButton.ghost, adminButton.sm, 'mr-1')}>
                              Từ chối
                            </button>
                          </>
                        )}
                        <button onClick={() => openEditForm(item)} className={adminButton.icon} title="Sửa" aria-label="Sửa">
                          <Edit3 className="w-4 h-4" strokeWidth={1.5} />
                        </button>
                        <button onClick={() => handleDuplicate(item)} className={adminButton.icon} title="Sao chép sang tập khác" aria-label="Sao chép sang tập khác">
                          <Copy className="w-4 h-4" strokeWidth={1.5} />
                        </button>
                        <button onClick={() => handleDelete(item.id)} className={cn(adminButton.icon, 'hover:text-admin-negative')} title="Xoá" aria-label="Xoá">
                          <Trash2 className="w-4 h-4" strokeWidth={1.5} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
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
            <button type="button" onClick={() => setShowForm(false)} className={adminButton.ghost}>
              Huỷ
            </button>
            <button type="submit" form="skip-intro-form" disabled={isSaving || !selectedMovie} className={adminButton.primary}>
              {isSaving && <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.5} />}
              {editingItem ? 'Lưu thay đổi' : 'Tạo'}
            </button>
          </>
        }
      >
        <form id="skip-intro-form" onSubmit={handleSave} className="space-y-4">
          <div className="relative" ref={dropdownRef}>
            <label className={adminField.label} htmlFor="skip-intro-movie">Phim</label>
            <div className="relative">
              <input id="skip-intro-movie" type="text" value={searchQuery} onChange={handleSearch} onFocus={() => setShowDropdown(true)}
                placeholder="Nhập tên phim"
                className={cn(adminField.input, 'pl-9 pr-9')} />
              <Search className="w-4 h-4 text-admin-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" strokeWidth={1.5} />
              {isSearching && <Loader2 className="w-4 h-4 text-admin-muted absolute right-3 top-1/2 -translate-y-1/2 animate-spin" strokeWidth={1.5} />}
            </div>
            {showDropdown && searchQuery.length > 0 && (
              <div className="absolute z-10 w-full mt-2 p-1 bg-admin-raised border border-admin-line rounded-xl shadow-[0_12px_32px_rgba(0,0,0,0.45)] max-h-60 overflow-y-auto custom-scrollbar admin-rise-in">
                {searchResults.length === 0 && !isSearching ? (
                  <div className="px-3 py-4 text-center text-sm text-admin-muted">Không tìm thấy phim nào</div>
                ) : (
                  searchResults.map(movie => (
                    <div key={movie.id} onClick={() => selectMovie(movie)}
                      className="flex items-center gap-3 p-2 rounded-lg hover:bg-admin-card cursor-pointer transition-colors duration-150 ease-admin">
                      <img src={movie.posterUrl} alt={movie.title} className="w-9 h-12 object-cover rounded-md bg-admin-card border border-admin-line" />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-admin-text truncate">{movie.title}</p>
                        <p className="text-xs text-admin-muted truncate">{movie.originalTitle || movie.title}</p>
                      </div>
                      {selectedMovie?.id === movie.id && <Check className="w-4 h-4 text-admin-positive flex-shrink-0" strokeWidth={1.5} />}
                    </div>
                  ))
                )}
              </div>
            )}
          </div>

          <div>
            <label className={adminField.label}>Tập phim</label>
            <input value={formEpisode} onChange={e => setFormEpisode(e.target.value)} placeholder="Để trống nếu là phim lẻ"
              className={cn(adminField.input, 'font-admin-mono tabular-nums')} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={adminField.label}>Bắt đầu (giây)</label>
              <input type="number" step="0.1" value={formIntroStart} onChange={e => setFormIntroStart(e.target.value)} required
                className={cn(adminField.input, 'font-admin-mono tabular-nums')} />
            </div>
            <div>
              <label className={adminField.label}>Kết thúc (giây)</label>
              <input type="number" step="0.1" value={formIntroEnd} onChange={e => setFormIntroEnd(e.target.value)} required
                className={cn(adminField.input, 'font-admin-mono tabular-nums')} />
            </div>
          </div>

          {selectedMovie && (
            <div className="flex items-center gap-3 p-3 bg-admin-raised border border-admin-line rounded-xl">
              {selectedMovie.posterUrl && (
                <img src={selectedMovie.posterUrl} alt="" className="w-8 h-11 object-cover rounded-md bg-admin-card" />
              )}
              <div className="min-w-0">
                <p className="text-sm text-admin-text truncate">{selectedMovie.title}</p>
                <p className="text-xs text-admin-muted font-admin-mono truncate">{selectedMovie.id}</p>
              </div>
            </div>
          )}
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
