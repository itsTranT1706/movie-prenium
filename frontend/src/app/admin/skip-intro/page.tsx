'use client';

import React, { useState, useEffect, useRef } from 'react';
import { skipIntroService } from '@/features/skip-intro/api';
import { apiClient } from '@/shared/lib/api';
import { toast } from 'sonner';
import { SkipForward, ThumbsUp, ThumbsDown, Plus, Loader2, Trash2, Edit3, Search, Check, Copy, ChevronDown, ChevronUp } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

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
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-black tracking-tight text-white flex items-center gap-3">
            <SkipForward className="w-8 h-8 text-white" />
            Skip Intro
          </h1>
          <p className="text-zinc-500 text-sm font-medium mt-2">
            Quản lý đóng góp thời gian mở đầu phim từ người dùng.
          </p>
        </div>
        <button onClick={openAddForm}
          className="bg-white text-black font-bold px-5 py-2.5 rounded-lg text-sm flex items-center gap-2 transition-all shadow-[0_0_15px_rgba(255,255,255,0.15)] hover:shadow-[0_0_20px_rgba(255,255,255,0.25)] border border-white">
          <Plus className="w-4 h-4" /> Tạo mới
        </button>
      </div>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/10 pb-6">
        <div className="flex items-center gap-2 border border-white/20 rounded-lg p-1 w-fit">
          {filters.map(f => (
            <button key={f} onClick={() => setStatusFilter(f)}
              className={`px-4 py-1.5 text-xs font-bold rounded-md transition-all whitespace-nowrap ${statusFilter === f ? 'bg-white text-black shadow-sm' : 'text-white/60 hover:text-white'}`}>
              {f === 'ALL' ? 'Tất cả' : f === 'PENDING' ? 'Chờ duyệt' : f === 'APPROVED' ? 'Đã duyệt' : 'Từ chối'}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3">
          <div className="relative">
            <input
              type="text"
              value={searchQueryList}
              onChange={e => setSearchQueryList(e.target.value)}
              placeholder="Tìm kiếm phim..."
              className="bg-[#121214] border border-white/20 rounded-lg pl-9 pr-4 py-2 text-xs text-white outline-none focus:border-white/50 transition-all w-48 md:w-60"
            />
            <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-2.5" />
          </div>

          <select
            value={sortOrder}
            onChange={e => setSortOrder(e.target.value as 'asc' | 'desc')}
            className="bg-[#121214] border border-white/20 rounded-lg px-3 py-2 text-xs text-white outline-none focus:border-white/50 transition-all cursor-pointer"
          >
            <option value="desc">Tên phim Z-A / Tập giảm dần</option>
            <option value="asc">Tên phim A-Z / Tập tăng dần</option>
          </select>
        </div>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 text-white/60 animate-spin" /></div>
      ) : processedGroups.length === 0 ? (
        <div className="border border-white/10 rounded-2xl p-16 text-center">
          <SkipForward className="w-16 h-16 text-zinc-600 mx-auto mb-4" />
          <p className="text-zinc-500 text-lg">Chưa có đóng góp nào khớp với bộ lọc</p>
          <p className="text-zinc-600 text-sm mt-1">Người dùng sẽ gửi đóng góp từ trang xem phim</p>
        </div>
      ) : (
        <div className="space-y-6">
          <AnimatePresence>
            {processedGroups.map(group => (
              <motion.div
                key={group.movieId}
                layout
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="border border-white/10 rounded-2xl bg-zinc-900/10 overflow-hidden"
              >
                {/* Group Header (Movie info) */}
                <div
                  onClick={() => toggleMovieExpand(group.movieId)}
                  className="bg-white/5 px-6 py-4 flex items-center gap-4 border-b border-white/10 cursor-pointer hover:bg-white/10 select-none transition-colors"
                >
                  {group.moviePoster && (
                    <img src={group.moviePoster} alt="" className="w-10 h-14 object-cover rounded bg-zinc-800 flex-shrink-0" />
                  )}
                  <div>
                    <h3 className="text-base font-bold text-white leading-tight">
                      {group.movieTitle || 'Không rõ tên phim'}
                    </h3>
                    <p className="text-[10px] text-zinc-500 font-mono mt-1">ID: {group.movieId}</p>
                  </div>
                  <div className="ml-auto flex items-center gap-4">
                    <span className="text-[11px] bg-white/10 px-2.5 py-1 rounded-full text-zinc-300 font-bold">
                      {group.intros.length} Đóng góp
                    </span>
                    <div className="text-zinc-400">
                      {expandedMovies[group.movieId] ? (
                        <ChevronUp className="w-4 h-4" />
                      ) : (
                        <ChevronDown className="w-4 h-4" />
                      )}
                    </div>
                  </div>
                </div>

                {/* Group Intros list */}
                <AnimatePresence initial={false}>
                  {expandedMovies[group.movieId] && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.2 }}
                      className="p-6 space-y-5 divide-y divide-white/5 overflow-hidden"
                    >
                      {group.intros.map((item, index) => (
                        <div key={item.id} className={`pt-5 first:pt-0 flex flex-col md:flex-row md:items-center justify-between gap-6`}>
                          <div className="flex-1 min-w-0 space-y-3">
                            <div className="flex items-center gap-3">
                              <StatusBadge status={item.status} />
                              {item.episodeNumber ? (
                                <span className="text-xs border border-white/20 px-2.5 py-0.5 rounded text-zinc-300 font-bold flex-shrink-0">
                                  Tập {item.episodeNumber}
                                </span>
                              ) : (
                                <span className="text-xs border border-white/10 px-2.5 py-0.5 rounded text-zinc-500 font-bold flex-shrink-0">
                                  Phim lẻ
                                </span>
                              )}
                            </div>

                            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
                              <div>
                                <span className="text-zinc-500 text-[10px] uppercase block mb-0.5">Bắt đầu</span>
                                <span className="text-white text-lg font-bold font-mono">{formatDuration(item.introStart)}</span>
                                <span className="text-zinc-500 text-xs ml-1">({item.introStart}s)</span>
                              </div>
                              <div className="text-zinc-600 text-xl">→</div>
                              <div>
                                <span className="text-zinc-500 text-[10px] uppercase block mb-0.5">Kết thúc</span>
                                <span className="text-white text-lg font-bold font-mono">{formatDuration(item.introEnd)}</span>
                                <span className="text-zinc-500 text-xs ml-1">({item.introEnd}s)</span>
                              </div>
                              <div className="border-l border-white/10 pl-6">
                                <span className="text-zinc-500 text-[10px] uppercase block mb-0.5">Độ dài</span>
                                <span className="text-white text-lg font-bold">{(item.introEnd - item.introStart).toFixed(1)}s</span>
                              </div>
                            </div>

                            <div className="w-full max-w-xl h-1.5 border border-white/10 rounded-full overflow-hidden bg-transparent">
                              <div className="h-full bg-white/40 rounded-full" style={{
                                width: `${Math.min((item.introEnd - item.introStart) / 300 * 100, 100)}%`,
                                marginLeft: `${Math.min(item.introStart / 300 * 100, 90)}%`
                              }} />
                            </div>

                            <div className="flex items-center gap-4 text-xs text-zinc-500">
                              <span className="flex items-center gap-1.5"><ThumbsUp className="w-3.5 h-3.5 text-white/60" />{item.upvotes}</span>
                              <span className="flex items-center gap-1.5"><ThumbsDown className="w-3.5 h-3.5 text-white/40" />{item.downvotes}</span>
                              <span>• {new Date(item.createdAt).toLocaleDateString('vi-VN')}</span>
                              {item.contributor && <span>• Bởi: <span className="text-zinc-400">{item.contributor.name || item.contributor.email}</span></span>}
                            </div>
                          </div>

                          <div className="flex items-center gap-2 flex-shrink-0 self-start md:self-center">
                            {item.status === 'PENDING' && (
                              <>
                                <button onClick={() => handleApprove(item.id)}
                                  className="px-4 py-2 border border-white/30 hover:bg-white hover:text-black text-white font-bold text-xs rounded-lg transition-all flex items-center gap-2">
                                  <ThumbsUp className="w-3.5 h-3.5" /> Duyệt
                                </button>
                                <button onClick={() => handleReject(item.id)}
                                  className="px-4 py-2 border border-white/20 hover:bg-white/10 text-white/60 hover:text-white text-xs rounded-lg transition-all flex items-center gap-2">
                                  <ThumbsDown className="w-3.5 h-3.5" /> Từ chối
                                </button>
                              </>
                            )}
                            <button onClick={() => openEditForm(item)} className="p-2 border border-white/20 hover:bg-white/10 rounded-lg transition-all" title="Sửa">
                              <Edit3 className="w-4 h-4 text-white/60" />
                            </button>
                            <button onClick={() => handleDuplicate(item)} className="p-2 border border-white/20 hover:bg-white/10 rounded-lg transition-all" title="Nhân bản sang tập khác">
                              <Copy className="w-4 h-4 text-white/60" />
                            </button>
                            <button onClick={() => handleDelete(item.id)} className="p-2 border border-white/20 hover:bg-white/10 rounded-lg transition-all" title="Xóa">
                              <Trash2 className="w-4 h-4 text-white/60" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}

      <AnimatePresence>
        {showForm && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4" onClick={() => setShowForm(false)}>
            <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }}
              className="bg-black border border-white/20 rounded-2xl p-6 w-full max-w-lg" onClick={e => e.stopPropagation()}>
              <h2 className="text-lg font-bold text-white mb-6">{editingItem ? 'Sửa Skip Intro' : 'Tạo Skip Intro mới'}</h2>
              <form onSubmit={handleSave} className="space-y-5">
                <div className="relative" ref={dropdownRef}>
                  <label className="text-sm text-zinc-400 mb-1.5 block">Chọn phim</label>
                  <div className="relative">
                    <input type="text" value={searchQuery} onChange={handleSearch} onFocus={() => setShowDropdown(true)}
                      placeholder="Nhập tên phim để tìm kiếm..."
                      className="w-full bg-[#121214] border border-white/20 rounded-lg pl-10 pr-4 py-3 text-white outline-none focus:border-white/50 transition-all" />
                    <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-3.5" />
                    {isSearching && <Loader2 className="w-4 h-4 text-zinc-500 absolute right-3.5 top-3.5 animate-spin" />}
                  </div>
                  <AnimatePresence>
                    {showDropdown && searchQuery.length > 0 && (
                      <motion.div initial={{ opacity: 0, y: -5 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -5 }}
                        className="absolute z-10 w-full mt-2 bg-[#1a1a1f] border border-white/10 rounded-lg shadow-xl overflow-hidden max-h-60 overflow-y-auto">
                        {searchResults.length === 0 && !isSearching ? (
                          <div className="p-4 text-center text-sm text-zinc-500">Không tìm thấy phim nào</div>
                        ) : (
                          searchResults.map(movie => (
                            <div key={movie.id} onClick={() => selectMovie(movie)}
                              className="flex items-center gap-3 p-3 hover:bg-white/5 cursor-pointer transition-colors border-b border-white/5 last:border-0">
                              <img src={movie.posterUrl} alt={movie.title} className="w-10 h-14 object-cover rounded bg-zinc-800" />
                              <div className="flex-1 min-w-0">
                                <h4 className="text-white font-medium truncate">{movie.title}</h4>
                                <p className="text-xs text-zinc-500 truncate">{movie.originalTitle || movie.title}</p>
                              </div>
                              {selectedMovie?.id === movie.id && <Check className="w-4 h-4 text-white flex-shrink-0" />}
                            </div>
                          ))
                        )}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                <div>
                  <label className="text-sm text-zinc-400 mb-1.5 block">Episode <span className="text-zinc-600">(tuỳ chọn)</span></label>
                  <input value={formEpisode} onChange={e => setFormEpisode(e.target.value)} placeholder="Để trống nếu là phim lẻ"
                    className="w-full bg-[#121214] border border-white/20 rounded-lg px-4 py-3 text-white outline-none focus:border-white/50 transition-all" />
                </div>
                <div className="grid grid-cols-2 gap-5">
                  <div>
                    <label className="text-sm text-zinc-400 mb-1.5 block">Intro Start (giây)</label>
                    <input type="number" step="0.1" value={formIntroStart} onChange={e => setFormIntroStart(e.target.value)} required
                      className="w-full bg-[#121214] border border-white/20 rounded-lg px-4 py-3 text-white outline-none focus:border-white/50 transition-all" />
                  </div>
                  <div>
                    <label className="text-sm text-zinc-400 mb-1.5 block">Intro End (giây)</label>
                    <input type="number" step="0.1" value={formIntroEnd} onChange={e => setFormIntroEnd(e.target.value)} required
                      className="w-full bg-[#121214] border border-white/20 rounded-lg px-4 py-3 text-white outline-none focus:border-white/50 transition-all" />
                  </div>
                </div>

                {selectedMovie && (
                  <div className="flex items-center gap-3 p-3 border border-white/10 rounded-lg bg-white/5">
                    {selectedMovie.posterUrl && (
                      <img src={selectedMovie.posterUrl} alt="" className="w-8 h-11 object-cover rounded bg-zinc-800" />
                    )}
                    <div>
                      <p className="text-white text-sm font-medium">{selectedMovie.title}</p>
                      <p className="text-zinc-500 text-xs font-mono">ID: {selectedMovie.id}</p>
                    </div>
                  </div>
                )}

                <div className="flex gap-3 pt-2">
                  <button type="button" onClick={() => setShowForm(false)}
                    className="flex-1 border border-white/20 hover:bg-white/10 text-white font-medium py-3 rounded-lg transition-all">
                    Hủy
                  </button>
                  <button type="submit" disabled={isSaving || !selectedMovie}
                    className="flex-1 bg-white text-black font-bold py-3 rounded-lg transition-all disabled:opacity-50 flex items-center justify-center gap-2 shadow-[0_0_15px_rgba(255,255,255,0.15)]">
                    {isSaving && <Loader2 className="w-4 h-4 animate-spin" />}
                    {editingItem ? 'Cập nhật' : 'Tạo mới'}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    PENDING: 'border border-white/40 text-white/80',
    APPROVED: 'bg-white text-black border border-white',
    REJECTED: 'border border-white/20 text-white/40',
  };
  const labels: Record<string, string> = {
    PENDING: 'Chờ duyệt',
    APPROVED: 'Đã duyệt',
    REJECTED: 'Từ chối',
  };
  return (
    <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${styles[status] || styles.PENDING}`}>
      {labels[status] || status}
    </span>
  );
}
