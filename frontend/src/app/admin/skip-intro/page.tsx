'use client';

import React, { useState, useEffect, useRef } from 'react';
import { skipIntroService } from '@/features/skip-intro/api';
import { apiClient } from '@/shared/lib/api';
import { toast } from 'sonner';
import { SkipForward, ThumbsUp, ThumbsDown, Plus, Loader2, Trash2, Edit3, Search, Check } from 'lucide-react';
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
      if (res.success) setItems(res.data);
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

      <div className="flex items-center gap-2 border border-white/20 rounded-lg p-1 w-fit">
        {filters.map(f => (
          <button key={f} onClick={() => setStatusFilter(f)}
            className={`px-4 py-1.5 text-xs font-bold rounded-md transition-all whitespace-nowrap ${statusFilter === f ? 'bg-white text-black shadow-sm' : 'text-white/60 hover:text-white'}`}>
            {f === 'ALL' ? 'Tất cả' : f === 'PENDING' ? 'Chờ duyệt' : f === 'APPROVED' ? 'Đã duyệt' : 'Từ chối'}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 text-white/60 animate-spin" /></div>
      ) : items.length === 0 ? (
        <div className="border border-white/10 rounded-2xl p-16 text-center">
          <SkipForward className="w-16 h-16 text-zinc-600 mx-auto mb-4" />
          <p className="text-zinc-500 text-lg">Chưa có đóng góp nào</p>
          <p className="text-zinc-600 text-sm mt-1">Người dùng sẽ gửi đóng góp từ trang xem phim</p>
        </div>
      ) : (
        <div className="space-y-4">
          <AnimatePresence>
            {items.map(item => (
              <motion.div key={item.id} layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}
                className="border border-white/10 rounded-2xl p-6 hover:border-white/30 transition-all bg-transparent">
                <div className="flex items-start justify-between gap-6">
                  <div className="flex-1 min-w-0 space-y-3">
                    <div className="flex items-center gap-3">
                      <StatusBadge status={item.status} />
                      {item.moviePoster && (
                        <img src={item.moviePoster} alt="" className="w-8 h-11 object-cover rounded bg-zinc-800 flex-shrink-0" />
                      )}
                      <span className="text-sm text-white font-medium truncate max-w-[300px]">
                        {item.movieTitle || item.movieId.slice(0, 12) + '...'}
                      </span>
                      {item.episodeNumber && (
                        <span className="text-sm border border-white/20 px-2 py-0.5 rounded text-zinc-300 flex-shrink-0">
                          Tập {item.episodeNumber}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-6 text-base">
                      <div>
                        <span className="text-zinc-500 text-xs block mb-0.5">Bắt đầu</span>
                        <span className="text-white text-xl font-bold font-mono">{formatDuration(item.introStart)}</span>
                        <span className="text-zinc-500 text-sm ml-1">({item.introStart}s)</span>
                      </div>
                      <div className="text-zinc-600 text-2xl">→</div>
                      <div>
                        <span className="text-zinc-500 text-xs block mb-0.5">Kết thúc</span>
                        <span className="text-white text-xl font-bold font-mono">{formatDuration(item.introEnd)}</span>
                        <span className="text-zinc-500 text-sm ml-1">({item.introEnd}s)</span>
                      </div>
                      <div className="border-l border-white/10 pl-6">
                        <span className="text-zinc-500 text-xs block mb-0.5">Độ dài</span>
                        <span className="text-white text-xl font-bold">{(item.introEnd - item.introStart).toFixed(1)}s</span>
                      </div>
                    </div>

                    <div className="w-full max-w-xl h-2 border border-white/20 rounded-full overflow-hidden bg-transparent">
                      <div className="h-full bg-white/60 rounded-full" style={{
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

                  <div className="flex items-center gap-2 flex-shrink-0">
                    {item.status === 'PENDING' && (
                      <>
                        <button onClick={() => handleApprove(item.id)}
                          className="px-4 py-2 border border-white/30 hover:bg-white hover:text-black text-white font-bold text-sm rounded-lg transition-all flex items-center gap-2">
                          <ThumbsUp className="w-4 h-4" /> Duyệt
                        </button>
                        <button onClick={() => handleReject(item.id)}
                          className="px-4 py-2 border border-white/20 hover:bg-white/10 text-white/60 hover:text-white text-sm rounded-lg transition-all flex items-center gap-2">
                          <ThumbsDown className="w-4 h-4" /> Từ chối
                        </button>
                      </>
                    )}
                    <button onClick={() => openEditForm(item)} className="p-2 border border-white/20 hover:bg-white/10 rounded-lg transition-all">
                      <Edit3 className="w-4 h-4 text-white/60" />
                    </button>
                    <button onClick={() => handleDelete(item.id)} className="p-2 border border-white/20 hover:bg-white/10 rounded-lg transition-all">
                      <Trash2 className="w-4 h-4 text-white/60" />
                    </button>
                  </div>
                </div>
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
