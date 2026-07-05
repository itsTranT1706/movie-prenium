'use client';

import React, { useState, useEffect, useRef } from 'react';
import { apiClient } from '@/shared/lib/api';
import { toast } from 'sonner';
import { Subtitles, Upload, Trash2, Search, Loader2, Check } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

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
      <div>
        <h1 className="text-3xl font-black tracking-tight text-white mb-2 flex items-center gap-3">
          <Subtitles className="w-8 h-8 text-[#e50914]" />
          Quản lý Phụ đề
        </h1>
        <p className="text-zinc-500 text-sm font-medium">
          Tải lên và quản lý phụ đề (.srt, .vtt) cho từng bộ phim.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Upload Form */}
        <div className="bg-[#121214] border border-white/5 p-6 rounded-2xl">
          <h2 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
            <Upload className="w-5 h-5 text-[#e50914]" />
            Tải lên Phụ đề
          </h2>
          <form onSubmit={handleUpload} className="space-y-4">
            
            {/* Movie Search */}
            <div className="relative" ref={dropdownRef}>
              <label className="block text-sm font-medium text-zinc-400 mb-1">Chọn Phim</label>
              <div className="relative">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={handleSearch}
                  onFocus={() => setShowDropdown(true)}
                  placeholder="Nhập tên phim để tìm kiếm..."
                  className="w-full bg-white/5 border border-white/10 rounded-lg pl-10 pr-4 py-2.5 text-white focus:border-[#e50914] focus:ring-1 focus:ring-[#e50914] transition-all outline-none"
                />
                <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-3.5" />
                {isSearching && (
                  <Loader2 className="w-4 h-4 text-zinc-500 absolute right-3.5 top-3.5 animate-spin" />
                )}
              </div>
              
              <AnimatePresence>
                {showDropdown && (searchQuery.length > 0) && (
                  <motion.div 
                    initial={{ opacity: 0, y: -5 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -5 }}
                    className="absolute z-10 w-full mt-2 bg-[#1a1a1f] border border-white/10 rounded-lg shadow-xl overflow-hidden max-h-60 overflow-y-auto"
                  >
                    {searchResults.length === 0 && !isSearching ? (
                      <div className="p-4 text-center text-sm text-zinc-500">
                        Không tìm thấy phim nào
                      </div>
                    ) : (
                      searchResults.map(movie => (
                        <div 
                          key={movie.id} 
                          onClick={() => selectMovie(movie)}
                          className="flex items-center gap-3 p-3 hover:bg-white/5 cursor-pointer transition-colors border-b border-white/5 last:border-0"
                        >
                          <img src={movie.posterUrl} alt={movie.title} className="w-10 h-14 object-cover rounded bg-zinc-800" />
                          <div className="flex-1 min-w-0">
                            <h4 className="text-white font-medium truncate">{movie.title}</h4>
                            <p className="text-xs text-zinc-500 truncate">{movie.originalTitle || movie.title}</p>
                          </div>
                          {selectedMovie?.id === movie.id && (
                            <Check className="w-4 h-4 text-green-500 flex-shrink-0" />
                          )}
                        </div>
                      ))
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-zinc-400 mb-1">Mã ngôn ngữ</label>
                <input
                  type="text"
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  placeholder="VD: vi, en"
                  className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2.5 text-white focus:border-[#e50914] transition-all outline-none"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-zinc-400 mb-1">Tên hiển thị</label>
                <input
                  type="text"
                  value={label}
                  onChange={(e) => setLabel(e.target.value)}
                  placeholder="VD: Tiếng Việt"
                  className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2.5 text-white focus:border-[#e50914] transition-all outline-none"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-zinc-400 mb-1">Tập phim (Tùy chọn)</label>
                <input
                  type="number"
                  value={episodeNumber}
                  onChange={(e) => setEpisodeNumber(e.target.value)}
                  placeholder="VD: 1"
                  className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2.5 text-white focus:border-[#e50914] transition-all outline-none"
                />
                <p className="text-xs text-zinc-500 mt-1">Để trống nếu là Phim Lẻ.</p>
              </div>
              <div className="flex items-center gap-3 pt-6">
                <input
                  type="checkbox"
                  id="isDefault"
                  checked={isDefault}
                  onChange={(e) => setIsDefault(e.target.checked)}
                  className="w-5 h-5 rounded border-white/10 bg-white/5 accent-[#e50914]"
                />
                <label htmlFor="isDefault" className="text-sm font-medium text-zinc-400 cursor-pointer">
                  Mặc định hiển thị
                </label>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-zinc-400 mb-1">File Phụ đề (.vtt, .srt)</label>
              <input
                type="file"
                accept=".vtt,.srt"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
                className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2.5 text-zinc-400 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-[#e50914] file:text-white hover:file:bg-[#e50914]/90 transition-all outline-none"
                required
              />
            </div>

            <button
              type="submit"
              disabled={isUploading || !selectedMovie}
              className="w-full bg-[#e50914] text-white font-bold py-3 px-4 rounded-lg hover:bg-[#e50914]/90 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {isUploading ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <Upload className="w-5 h-5" />
              )}
              {isUploading ? 'Đang tải lên...' : 'Tải lên ngay'}
            </button>
          </form>
        </div>

        {/* List Subtitles */}
        <div className="bg-[#121214] border border-white/5 p-6 rounded-2xl flex flex-col h-[600px]">
          <h2 className="text-xl font-bold text-white mb-6 flex items-center justify-between">
            <span className="flex items-center gap-2">
              <Search className="w-5 h-5 text-[#e50914]" />
              Danh sách Phụ đề
            </span>
            <button
              onClick={fetchSubtitles}
              disabled={!movieId || isLoading}
              className="text-sm bg-white/10 hover:bg-white/20 px-3 py-1.5 rounded-md transition-colors disabled:opacity-50 flex items-center gap-2"
            >
              {isLoading && <Loader2 className="w-4 h-4 animate-spin" />}
              Làm mới
            </button>
          </h2>

          <div className="flex-1 overflow-y-auto pr-2 space-y-3">
            {!movieId ? (
              <div className="h-full flex flex-col items-center justify-center text-zinc-500 text-sm text-center">
                <Search className="w-12 h-12 mb-4 opacity-20" />
                Hãy tìm và chọn một bộ phim bên trái <br /> để xem danh sách phụ đề của nó.
              </div>
            ) : isLoading ? (
              <div className="h-full flex items-center justify-center">
                <Loader2 className="w-8 h-8 text-[#e50914] animate-spin" />
              </div>
            ) : subtitles.length === 0 ? (
              <div className="h-full flex items-center justify-center text-zinc-500 text-sm">
                Chưa có phụ đề nào cho bộ phim này.
              </div>
            ) : (
              subtitles.map((sub) => (
                <motion.div
                  key={sub.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-white/5 border border-white/5 rounded-xl p-4 flex items-center justify-between group hover:border-white/20 transition-all"
                >
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-bold text-white">{sub.label}</span>
                      <span className="text-xs uppercase bg-white/10 px-2 py-0.5 rounded-full text-zinc-400">
                        {sub.language}
                      </span>
                      {sub.isDefault && (
                        <span className="text-xs uppercase bg-[#e50914]/20 text-[#e50914] px-2 py-0.5 rounded-full border border-[#e50914]/30">
                          Mặc định
                        </span>
                      )}
                    </div>
                    <div className="text-sm text-zinc-500">
                      {sub.episodeNumber ? `Tập ${sub.episodeNumber}` : 'Phim lẻ'} • Đã tải lên: {new Date(sub.createdAt).toLocaleDateString()}
                    </div>
                  </div>
                  <button
                    onClick={() => handleDelete(sub.id)}
                    disabled={isDeleting === sub.id}
                    className="p-2 text-zinc-500 hover:text-red-500 bg-white/5 hover:bg-red-500/10 rounded-lg transition-colors"
                  >
                    {isDeleting === sub.id ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Trash2 className="w-4 h-4" />
                    )}
                  </button>
                </motion.div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
