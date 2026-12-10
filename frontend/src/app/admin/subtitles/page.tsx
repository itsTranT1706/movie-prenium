'use client';

import React, { useState, useEffect, useRef } from 'react';
import { apiClient } from '@/shared/lib/api';
import { toast } from 'sonner';
import { Upload, Trash2, Search, Loader2, Check, RefreshCw } from 'lucide-react';
import { cn } from '@/shared/lib/utils';
import {
  adminButton,
  adminField,
  AdminEmpty,
  AdminPageHeader,
  AdminPanel,
  StatusDot,
} from '@/features/admin/components/admin-ui';

export default function SubtitlesManagementPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  
  const [selectedMovie, setSelectedMovie] = useState<any>(null);
  const [movieId, setMovieId] = useState('');
  
  const [subtitles, setSubtitles] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isDeleting, setIsDeleting] = useState<string | null>(null);

  const [file, setFile] = useState<File | null>(null);
  const [language, setLanguage] = useState('vi');
  const [label, setLabel] = useState('Tiếng Việt');
  const [episodeNumber, setEpisodeNumber] = useState('');
  const [isDefault, setIsDefault] = useState(false);

  const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    const query = e.target.value;
    setSearchQuery(query);
    setShowDropdown(true);

    if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);

    if (!query.trim()) {
      setSearchResults([]);
      return;
    }

    setIsSearching(true);
    searchTimeoutRef.current = setTimeout(async () => {
      try {
        const { data } = await apiClient.get<{ items?: any[] }>(`/movies/search/local?q=${encodeURIComponent(query)}&limit=10`);
        setSearchResults(data?.items || []);
      } catch (error) {
        console.error('Search error', error);
      } finally {
        setIsSearching(false);
      }
    }, 500);
  };

  const selectMovie = (movie: any) => {
    setSelectedMovie(movie);
    setMovieId(movie.id);
    setSearchQuery(movie.title);
    setShowDropdown(false);
  };

  useEffect(() => {
    if (movieId) {
      fetchSubtitles();
    }
  }, [movieId]);

  const fetchSubtitles = async () => {
    if (!movieId) return;
    setIsLoading(true);
    try {
      const response = await apiClient.get(`/subtitles/${movieId}`);
      setSubtitles(Array.isArray(response) ? response : []);
    } catch (error) {
      toast.error('Không thể tải danh sách phụ đề cho phim này');
    } finally {
      setIsLoading(false);
    }
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file || !movieId || !language || !label) {
      toast.error('Vui lòng điền đầy đủ thông tin và chọn file');
      return;
    }

    setIsUploading(true);
    const formData = new FormData();
    formData.append('file', file);
    formData.append('movieId', movieId);
    formData.append('language', language);
    formData.append('label', label);
    if (episodeNumber) formData.append('episodeNumber', episodeNumber);
    formData.append('isDefault', String(isDefault));

    try {
      await apiClient.request('/subtitles/upload', {
        method: 'POST',
        body: formData,
      });
      toast.success('Đã tải lên phụ đề thành công');
      setFile(null);
      fetchSubtitles(); // Refresh the list
    } catch (error) {
      toast.error('Lỗi khi tải lên phụ đề');
    } finally {
      setIsUploading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Bạn có chắc chắn muốn xóa phụ đề này không?')) return;
    
    setIsDeleting(id);
    try {
      await apiClient.request(`/subtitles/${id}`, { method: 'DELETE' });
      toast.success('Đã xóa phụ đề');
      fetchSubtitles();
    } catch (error) {
      toast.error('Lỗi khi xóa phụ đề');
    } finally {
      setIsDeleting(null);
    }
  };

  return (
    <div className="space-y-8 pb-10">
      <AdminPageHeader
        title="Phụ đề"
        description="Tải lên và quản lý phụ đề .srt, .vtt cho từng phim."
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 lg:items-start">
        {/* Upload Form */}
        <AdminPanel title="Tải lên phụ đề">
          <form onSubmit={handleUpload} className="space-y-4">

            {/* Movie Search */}
            <div className="relative" ref={dropdownRef}>
              <label className={adminField.label} htmlFor="subtitle-movie">Phim</label>
              <div className="relative">
                <input
                  id="subtitle-movie"
                  type="text"
                  value={searchQuery}
                  onChange={handleSearch}
                  onFocus={() => setShowDropdown(true)}
                  placeholder="Nhập tên phim"
                  className={cn(adminField.input, 'pl-9 pr-9')}
                />
                <Search className="w-4 h-4 text-admin-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" strokeWidth={1.5} />
                {isSearching && (
                  <Loader2 className="w-4 h-4 text-admin-muted absolute right-3 top-1/2 -translate-y-1/2 animate-spin" strokeWidth={1.5} />
                )}
              </div>

              {showDropdown && (searchQuery.length > 0) && (
                <div className="absolute z-10 w-full mt-2 p-1 bg-admin-raised border border-admin-line rounded-xl shadow-[0_12px_32px_rgba(0,0,0,0.45)] max-h-72 overflow-y-auto custom-scrollbar admin-rise-in">
                  {searchResults.length === 0 && !isSearching ? (
                    <div className="px-3 py-4 text-center text-sm text-admin-muted">
                      Không tìm thấy phim nào
                    </div>
                  ) : (
                    searchResults.map(movie => (
                      <div
                        key={movie.id}
                        onClick={() => selectMovie(movie)}
                        className="flex items-center gap-3 p-2 rounded-lg hover:bg-admin-card cursor-pointer transition-colors duration-150 ease-admin"
                      >
                        <img src={movie.posterUrl} alt={movie.title} className="w-9 h-12 object-cover rounded-md bg-admin-card border border-admin-line" />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm text-admin-text truncate">{movie.title}</p>
                          <p className="text-xs text-admin-muted truncate">{movie.originalTitle || movie.title}</p>
                        </div>
                        {selectedMovie?.id === movie.id && (
                          <Check className="w-4 h-4 text-admin-positive flex-shrink-0" strokeWidth={1.5} />
                        )}
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className={adminField.label}>Mã ngôn ngữ</label>
                <input
                  type="text"
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  placeholder="vi, en"
                  className={cn(adminField.input, 'font-admin-mono')}
                  required
                />
              </div>
              <div>
                <label className={adminField.label}>Tên hiển thị</label>
                <input
                  type="text"
                  value={label}
                  onChange={(e) => setLabel(e.target.value)}
                  placeholder="Tiếng Việt"
                  className={adminField.input}
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className={adminField.label}>Tập phim</label>
                <input
                  type="number"
                  value={episodeNumber}
                  onChange={(e) => setEpisodeNumber(e.target.value)}
                  placeholder="1"
                  className={cn(adminField.input, 'font-admin-mono tabular-nums')}
                />
                <p className={adminField.hint}>Để trống nếu là phim lẻ.</p>
              </div>
              <div className="flex items-center gap-2 h-9 mt-7">
                <input
                  type="checkbox"
                  id="isDefault"
                  checked={isDefault}
                  onChange={(e) => setIsDefault(e.target.checked)}
                  className={adminField.checkbox}
                />
                <label htmlFor="isDefault" className="text-sm text-admin-secondary cursor-pointer">
                  Bật mặc định
                </label>
              </div>
            </div>

            <div>
              <label className={adminField.label}>File phụ đề (.vtt, .srt)</label>
              <input
                type="file"
                accept=".vtt,.srt"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
                className="w-full text-sm text-admin-secondary file:mr-3 file:h-9 file:px-3 file:rounded-lg file:border file:border-admin-line file:bg-admin-raised file:text-sm file:text-admin-text hover:file:bg-[#2a2a2d] file:transition-colors file:duration-150 file:cursor-pointer"
                required
              />
            </div>

            <button
              type="submit"
              disabled={isUploading || !selectedMovie}
              className={cn(adminButton.primary, 'w-full')}
            >
              {isUploading ? (
                <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.5} />
              ) : (
                <Upload className="w-4 h-4" strokeWidth={1.5} />
              )}
              {isUploading ? 'Đang tải lên' : 'Tải lên'}
            </button>
          </form>
        </AdminPanel>

        {/* List Subtitles */}
        <AdminPanel
          title="Phụ đề của phim"
          description={selectedMovie ? selectedMovie.title : 'Chưa chọn phim'}
          className="flex flex-col h-[600px]"
          bodyClassName="flex-1 min-h-0 overflow-y-auto custom-scrollbar"
          actions={
            <button
              onClick={fetchSubtitles}
              disabled={!movieId || isLoading}
              className={cn(adminButton.ghost, adminButton.sm)}
            >
              <RefreshCw className={cn('w-4 h-4', isLoading && 'animate-spin')} strokeWidth={1.5} />
              Làm mới
            </button>
          }
        >
          {!movieId ? (
            <AdminEmpty
              title="Chưa chọn phim"
              description="Tìm và chọn một phim ở khung bên trái để xem phụ đề."
            />
          ) : isLoading ? (
            <div className="py-14 flex items-center justify-center gap-2 text-sm text-admin-muted">
              <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.5} />
              Đang tải
            </div>
          ) : subtitles.length === 0 ? (
            <AdminEmpty title="Phim này chưa có phụ đề" />
          ) : (
            <ul className="divide-y divide-admin-line -my-3">
              {subtitles.map((sub) => (
                <li key={sub.id} className="py-3 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-admin-text">{sub.label}</span>
                      <span className="font-admin-mono text-xs text-admin-muted">{sub.language}</span>
                      {sub.isDefault && (
                        <span className="inline-flex items-center gap-1.5 text-xs text-admin-secondary">
                          <StatusDot tone="positive" /> Mặc định
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-admin-muted">
                      {sub.episodeNumber ? `Tập ${sub.episodeNumber}` : 'Phim lẻ'} · tải lên{' '}
                      <span className="font-admin-mono tabular-nums">{new Date(sub.createdAt).toLocaleDateString()}</span>
                    </p>
                  </div>
                  <button
                    onClick={() => handleDelete(sub.id)}
                    disabled={isDeleting === sub.id}
                    className={cn(adminButton.icon, 'hover:text-admin-negative')}
                    aria-label="Xoá phụ đề"
                  >
                    {isDeleting === sub.id ? (
                      <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.5} />
                    ) : (
                      <Trash2 className="w-4 h-4" strokeWidth={1.5} />
                    )}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </AdminPanel>
      </div>
    </div>
  );
}
