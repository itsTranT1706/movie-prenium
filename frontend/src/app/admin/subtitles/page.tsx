'use client';

import React, { useState, useEffect, useRef } from 'react';
import { apiClient } from '@/shared/lib/api';
import { toast } from 'sonner';
import { Upload, Trash2, Search, Loader2, Check, RefreshCw } from 'lucide-react';
import { cn } from '@/shared/lib/utils';
import { AdminEmpty, AdminPageHeader, StatusLabel } from '@/features/admin/components/admin-ui';
import { AdminDataTable, type ColumnDef } from '@/features/admin/components/admin-data-table';
import { Button } from '@/features/admin/ui/button';
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/features/admin/ui/card';
import { Checkbox } from '@/features/admin/ui/checkbox';
import { Field, FieldDescription, FieldGroup, FieldLabel } from '@/features/admin/ui/field';
import { Input } from '@/features/admin/ui/input';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/features/admin/ui/input-group';
import { Badge } from '@/features/admin/ui/badge';

/** Fields of a subtitle row the table reads. */
interface SubtitleRow {
  id: string;
  label: string;
  language: string;
  isDefault?: boolean;
  episodeNumber?: number | null;
  createdAt: string;
}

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
  /** Uploads so far; a new key empties the file input. */
  const [uploads, setUploads] = useState(0);
  /** The episode the list shows; null shows every one. */
  const [shownEpisode, setShownEpisode] = useState<number | null>(null);

  const isSeries = selectedMovie?.mediaType === 'tv';
  // Players treat a subtitle without an episode as one of episode 1.
  const episodeOf = (row: { episodeNumber?: number | null }) => row.episodeNumber || 1;
  const episodes = [...new Set(subtitles.map(episodeOf))].sort((a, b) => a - b);
  const shownSubtitles = shownEpisode === null ? subtitles : subtitles.filter((s) => episodeOf(s) === shownEpisode);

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
    setSubtitles([]);
    setShownEpisode(null);
    setEpisodeNumber('');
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
      const response = await apiClient.get(`/subtitles/${movieId}/all`);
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

    if (isSeries && !episodeNumber) {
      toast.error('Phim bộ cần chọn số tập cho phụ đề');
      return;
    }
    const target = Number(episodeNumber) || 1;
    const isRepeated = subtitles.some((s) => episodeOf(s) === target && s.language === language && s.label === label);
    if (isRepeated && !confirm(`${isSeries ? `Tập ${target}` : 'Phim này'} đã có phụ đề "${label}". Vẫn tải thêm một bản nữa?`)) return;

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
      setUploads((n) => n + 1);
      if (isSeries) setShownEpisode(target);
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

  const subtitleColumns: ColumnDef<SubtitleRow>[] = [
    {
      accessorKey: 'label',
      header: 'Phụ đề',
      cell: ({ row }) => (
        <div className="flex items-center gap-2">
          <span className="text-sm text-ad-foreground">{row.original.label}</span>
          <Badge variant="outline" className="font-admin-mono font-normal">{row.original.language}</Badge>
          {row.original.isDefault && <StatusLabel tone="positive">Mặc định</StatusLabel>}
        </div>
      ),
    },
    {
      id: 'episode',
      header: 'Tập',
      cell: ({ row }) => (
        <span className="text-sm text-ad-muted-foreground">
          {isSeries || row.original.episodeNumber ? (
            <>Tập <span className="font-admin-mono tabular-nums">{episodeOf(row.original)}</span></>
          ) : 'Phim lẻ'}
        </span>
      ),
    },
    {
      accessorKey: 'createdAt',
      header: 'Ngày tải lên',
      cell: ({ row }) => (
        <span className="font-admin-mono text-sm tabular-nums text-ad-muted-foreground">
          {new Date(row.original.createdAt).toLocaleDateString()}
        </span>
      ),
    },
    {
      id: 'actions',
      header: () => <span className="sr-only">Thao tác</span>,
      cell: ({ row }) => (
        <div className="flex justify-end">
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => handleDelete(row.original.id)}
            disabled={isDeleting === row.original.id}
            className="hover:text-ad-destructive"
            aria-label="Xoá phụ đề"
          >
            {isDeleting === row.original.id ? <Loader2 className="animate-spin" /> : <Trash2 />}
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6 pb-10">
      <AdminPageHeader
        title="Phụ đề"
        description="Tải lên và quản lý phụ đề .srt, .vtt cho từng phim."
      />

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] xl:items-start">
        {/* Upload Form */}
        <Card>
          <CardHeader>
            <CardTitle>Tải lên phụ đề</CardTitle>
            <CardDescription>Chọn phim, điền thông tin rồi chọn file.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleUpload}>
              <FieldGroup className="gap-5">
                {/* Movie Search */}
                <Field className="relative" ref={dropdownRef}>
                  <FieldLabel htmlFor="subtitle-movie">Phim</FieldLabel>
                  <InputGroup>
                    <InputGroupAddon>
                      <Search />
                    </InputGroupAddon>
                    <InputGroupInput
                      id="subtitle-movie"
                      type="text"
                      value={searchQuery}
                      onChange={handleSearch}
                      onFocus={() => setShowDropdown(true)}
                      placeholder="Nhập tên phim"
                    />
                    {isSearching && (
                      <InputGroupAddon align="inline-end">
                        <Loader2 className="animate-spin" />
                      </InputGroupAddon>
                    )}
                  </InputGroup>

                  {showDropdown && (searchQuery.length > 0) && (
                    <div className="custom-scrollbar absolute top-full z-10 mt-2 max-h-72 w-full overflow-y-auto rounded-lg bg-ad-popover p-1 text-ad-popover-foreground shadow-md ring-1 ring-ad-foreground/10">
                      {searchResults.length === 0 && !isSearching ? (
                        <div className="px-3 py-4 text-center text-sm text-ad-muted-foreground">
                          Không tìm thấy phim nào
                        </div>
                      ) : (
                        searchResults.map(movie => (
                          <div
                            key={movie.id}
                            onClick={() => selectMovie(movie)}
                            className="flex cursor-pointer items-center gap-3 rounded-md p-2 transition-colors hover:bg-ad-accent"
                          >
                            <img src={movie.posterUrl} alt={movie.title} className="h-12 w-9 rounded-md bg-ad-muted object-cover ring-1 ring-ad-foreground/10" />
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm text-ad-foreground">{movie.title}</p>
                              <p className="truncate text-xs text-ad-muted-foreground">{movie.originalTitle || movie.title}</p>
                            </div>
                            {selectedMovie?.id === movie.id && (
                              <Check className="size-4 flex-shrink-0 text-emerald-400" />
                            )}
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </Field>

                <div className="grid grid-cols-2 gap-4">
                  <Field>
                    <FieldLabel htmlFor="subtitle-language">Mã ngôn ngữ</FieldLabel>
                    <Input
                      id="subtitle-language"
                      type="text"
                      value={language}
                      onChange={(e) => setLanguage(e.target.value)}
                      placeholder="vi, en"
                      className="font-admin-mono"
                      required
                    />
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="subtitle-label">Tên hiển thị</FieldLabel>
                    <Input
                      id="subtitle-label"
                      type="text"
                      value={label}
                      onChange={(e) => setLabel(e.target.value)}
                      placeholder="Tiếng Việt"
                      required
                    />
                  </Field>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <Field>
                    <FieldLabel htmlFor="subtitle-episode">Tập phim</FieldLabel>
                    <Input
                      id="subtitle-episode"
                      type="number"
                      min={1}
                      required={isSeries}
                      value={episodeNumber}
                      onChange={(e) => setEpisodeNumber(e.target.value)}
                      placeholder={isSeries ? 'Số tập' : 'Trống'}
                      className="font-admin-mono tabular-nums"
                    />
                    <FieldDescription>{isSeries ? 'Bắt buộc với phim bộ.' : 'Để trống nếu là phim lẻ.'}</FieldDescription>
                  </Field>
                  <Field orientation="horizontal" className="self-start pt-7">
                    <Checkbox
                      id="isDefault"
                      checked={isDefault}
                      onCheckedChange={(checked) => setIsDefault(checked)}
                    />
                    <FieldLabel htmlFor="isDefault" className="font-normal">Bật mặc định</FieldLabel>
                  </Field>
                </div>

                <Field>
                  <FieldLabel htmlFor="subtitle-file">File phụ đề (.vtt, .srt)</FieldLabel>
                  <Input
                    key={uploads}
                    id="subtitle-file"
                    type="file"
                    accept=".vtt,.srt"
                    onChange={(e) => setFile(e.target.files?.[0] || null)}
                    className="text-ad-muted-foreground file:text-ad-foreground"
                    required
                  />
                </Field>

                <Button type="submit" disabled={isUploading || !selectedMovie} className="w-full">
                  {isUploading ? <Loader2 className="animate-spin" /> : <Upload />}
                  {isUploading ? 'Đang tải lên' : 'Tải lên'}
                </Button>
              </FieldGroup>
            </form>
          </CardContent>
        </Card>

        {/* List Subtitles */}
        <Card className="gap-0 pb-0">
          <CardHeader className="border-b pb-4">
            <CardTitle>Phụ đề của phim</CardTitle>
            <CardDescription>{selectedMovie ? selectedMovie.title : 'Chưa chọn phim'}</CardDescription>
            <CardAction>
              <Button variant="outline" size="sm" onClick={fetchSubtitles} disabled={!movieId || isLoading}>
                <RefreshCw className={cn(isLoading && 'animate-spin')} />
                Làm mới
              </Button>
            </CardAction>
          </CardHeader>
          {!movieId ? (
            <CardContent className="py-6">
              <AdminEmpty
                title="Chưa chọn phim"
                description="Tìm và chọn một phim ở khung bên trái để xem phụ đề."
              />
            </CardContent>
          ) : isLoading ? (
            <div className="flex items-center justify-center gap-2 py-14 text-sm text-ad-muted-foreground">
              <Loader2 className="size-4 animate-spin" />
              Đang tải
            </div>
          ) : subtitles.length === 0 ? (
            <CardContent className="py-6">
              <AdminEmpty title="Phim này chưa có phụ đề" />
            </CardContent>
          ) : (
            <>
              {isSeries && (
                <div className="flex flex-wrap gap-2 border-b px-6 py-3" role="group" aria-label="Lọc theo tập">
                  {[null, ...episodes].map((episode) => (
                    <Button
                      key={episode ?? 'all'}
                      type="button"
                      size="sm"
                      variant={shownEpisode === episode ? 'default' : 'outline'}
                      aria-pressed={shownEpisode === episode}
                      onClick={() => {
                        setShownEpisode(episode);
                        if (episode) setEpisodeNumber(String(episode));
                      }}
                    >
                      {episode ? `Tập ${episode}` : 'Tất cả'}
                      <span className="font-admin-mono tabular-nums opacity-60">
                        {episode ? subtitles.filter((s) => episodeOf(s) === episode).length : subtitles.length}
                      </span>
                    </Button>
                  ))}
                </div>
              )}
              <AdminDataTable
                key={shownEpisode ?? 'all'}
                data={shownSubtitles}
                columns={subtitleColumns}
                getRowId={(row) => row.id}
                unit="phụ đề"
              />
            </>
          )}
        </Card>
      </div>
    </div>
  );
}
