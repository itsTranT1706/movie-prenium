'use client';

import React, { useState, useEffect } from 'react';
import { Search, Loader2, Check, Trash2, Save } from 'lucide-react';
import { apiClient } from '@/shared/lib/api';
import { toast } from 'sonner';
import { cn } from '@/shared/lib/utils';
import { Button } from '@/features/admin/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/features/admin/ui/dialog';
import { Field, FieldLabel } from '@/features/admin/ui/field';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/features/admin/ui/input-group';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/features/admin/ui/select';

/** Base UI Select over plain string values; '' is the "no filter" option. */
function OptionSelect({
    value,
    options,
    onValue,
    ariaLabel,
    className,
}: {
    value: string;
    options: { value: string; label: string }[];
    onValue: (value: string) => void;
    ariaLabel?: string;
    className?: string;
}) {
    return (
        <Select items={options} value={value} onValueChange={(next) => onValue((next as string | null) ?? '')}>
            <SelectTrigger className={className} aria-label={ariaLabel}>
                <SelectValue />
            </SelectTrigger>
            <SelectContent>
                {options.map((option) => (
                    <SelectItem key={option.value || 'none'} value={option.value}>
                        {option.label}
                    </SelectItem>
                ))}
            </SelectContent>
        </Select>
    );
}
import { Movie } from '@/types';

interface CuratedMovieBatchAddModalProps {
    isOpen: boolean;
    onClose: () => void;
    listKey: string;
    onSuccess: () => void;
}

const GENRES = [
    { label: 'Hành động', slug: 'hanh-dong' },
    { label: 'Cổ trang', slug: 'co-trang' },
    { label: 'Chiến tranh', slug: 'chien-tranh' },
    { label: 'Viễn tưởng', slug: 'vien-tuong' },
    { label: 'Kinh dị', slug: 'kinh-di' },
    { label: 'Tài liệu', slug: 'tai-lieu' },
    { label: 'Bí ẩn', slug: 'bi-an' },
    { label: 'Phim hài', slug: 'phim-hai' },
    { label: 'Tâm lý', slug: 'tam-ly' },
    { label: 'Gia đình', slug: 'gia-dinh' },
    { label: 'Học đường', slug: 'hoc-duong' },
    { label: 'Kịch tính', slug: 'kich-tinh' },
    { label: 'Kinh điển', slug: 'kinh-dien' },
];

const COUNTRIES = [
    { label: 'Trung Quốc', slug: 'trung-quoc' },
    { label: 'Hàn Quốc', slug: 'han-quoc' },
    { label: 'Âu Mỹ', slug: 'au-my' },
    { label: 'Nhật Bản', slug: 'nhat-ban' },
    { label: 'Thái Lan', slug: 'thai-lan' },
    { label: 'Hồng Kông', slug: 'hong-kong' },
    { label: 'Đài Loan', slug: 'dai-loan' },
    { label: 'Việt Nam', slug: 'viet-nam' },
];

const TYPES = [
    { label: 'Phim bộ', slug: 'phim-bo' },
    { label: 'Phim lẻ', slug: 'phim-le' },
    { label: 'Hoạt hình', slug: 'hoat-hinh' },
    { label: 'TV Shows', slug: 'tv-shows' },
];

export function CuratedMovieBatchAddModal({ isOpen, onClose, listKey, onSuccess }: CuratedMovieBatchAddModalProps) {
    const [isLoading, setIsLoading] = useState(false);
    const [isSearching, setIsSearching] = useState(false);
    const [searchResults, setSearchResults] = useState<Movie[]>([]);
    const [selectedMovies, setSelectedMovies] = useState<Movie[]>([]);
    
    // Filters
    const [filters, setFilters] = useState({
        search: '',
        genre: '',
        country: '',
        type: '',
        page: 1
    });

    const handleSearch = async (e?: React.FormEvent) => {
        if (e) e.preventDefault();
        setIsSearching(true);
        try {
            const response = await apiClient.filterMovies({
                search: filters.search || undefined,
                genres: filters.genre ? [filters.genre] : undefined,
                countries: filters.country ? [filters.country] : undefined,
                type: filters.type || undefined,
                page: filters.page,
                limit: 20
            });
            
            if (response.success && response.data) {
                setSearchResults(response.data);
            }
        } catch (error) {
            toast.error('Lỗi khi tìm kiếm phim');
        } finally {
            setIsSearching(false);
        }
    };

    // Auto search when filters change (except text search)
    useEffect(() => {
        if (isOpen) {
            handleSearch();
        }
    }, [filters.genre, filters.country, filters.type, filters.page, isOpen]);

    const toggleSelect = (movie: Movie) => {
        const isSelected = selectedMovies.some(m => m.id === movie.id);
        if (isSelected) {
            setSelectedMovies(prev => prev.filter(m => m.id !== movie.id));
        } else {
            setSelectedMovies(prev => [...prev, movie]);
        }
    };

    const [batchCategory, setBatchCategory] = useState('');

    const handleBulkSubmit = async () => {
        if (selectedMovies.length === 0) return;
        
        setIsLoading(true);
        try {
            const moviesToAdd = selectedMovies.map(m => ({
                title: m.title,
                originalTitle: m.originalTitle || '',
                slug: m.slug,
                externalId: m.externalId || m.slug,
                mediaType: m.mediaType === 'tv' ? 'TV' : 'MOVIE',
                description: m.description || '',
                posterUrl: m.posterUrl || '',
                backdropUrl: m.backdropUrl || '',
                logoUrl: m.logoUrl || '',
                rating: m.rating || 0,
                genres: m.genres || [],
                isActive: true,
                listKey: listKey,
                category: batchCategory || undefined
            }));

            const response = await apiClient.request<{ addedCount: number; skippedCount: number }>('/curated-movies/bulk', {
                method: 'POST',
                body: JSON.stringify({ movies: moviesToAdd })
            });

            if (response.success && response.data) {
                const { addedCount, skippedCount } = response.data;
                if (addedCount > 0) {
                    toast.success(`Đã thêm ${addedCount} phim mới.${skippedCount > 0 ? ` (Bỏ qua ${skippedCount} phim đã có)` : ''}`);
                } else if (skippedCount > 0) {
                    toast.info(`Tất cả ${skippedCount} phim này đều đã có trong danh sách.`);
                }
                setSelectedMovies([]);
                setBatchCategory('');
                onSuccess();
            } else {
                toast.error('Lỗi: ' + response.error);
            }
        } catch (error) {
            toast.error('Đã xảy ra lỗi khi thêm hàng loạt');
        } finally {
            setIsLoading(false);
        }
    };

    if (!isOpen) return null;


    return (
        <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="flex h-[90dvh] flex-col gap-0 overflow-hidden p-0 sm:max-w-6xl">
                {/* Header */}
                <DialogHeader className="border-b px-6 pt-5 pb-4 pr-12">
                    <DialogTitle>Thêm nhiều phim</DialogTitle>
                    <DialogDescription>
                        Vào mục <span className="font-admin-mono">{listKey}</span>
                    </DialogDescription>
                </DialogHeader>

                <div className="flex flex-1 overflow-hidden">
                    {/* Left: Filters & Search Results */}
                    <div className="flex flex-1 flex-col overflow-hidden border-r">
                        {/* Filter Bar */}
                        <div className="space-y-3 border-b px-6 py-4">
                            <form onSubmit={handleSearch} className="flex gap-2">
                                <InputGroup className="flex-1">
                                    <InputGroupAddon>
                                        <Search />
                                    </InputGroupAddon>
                                    <InputGroupInput
                                        placeholder="Tên phim"
                                        value={filters.search}
                                        onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value }))}
                                    />
                                </InputGroup>
                                <Button type="submit" variant="outline">Tìm</Button>
                            </form>

                            <div className="flex flex-wrap gap-2">
                                <OptionSelect
                                    ariaLabel="Loại phim"
                                    className="min-w-36"
                                    value={filters.type}
                                    options={[{ value: '', label: 'Tất cả loại' }, ...TYPES.map(t => ({ value: t.slug, label: t.label }))]}
                                    onValue={(value) => setFilters(prev => ({ ...prev, type: value, page: 1 }))}
                                />
                                <OptionSelect
                                    ariaLabel="Thể loại"
                                    className="min-w-36"
                                    value={filters.genre}
                                    options={[{ value: '', label: 'Thể loại' }, ...GENRES.map(g => ({ value: g.slug, label: g.label }))]}
                                    onValue={(value) => setFilters(prev => ({ ...prev, genre: value, page: 1 }))}
                                />
                                <OptionSelect
                                    ariaLabel="Quốc gia"
                                    className="min-w-36"
                                    value={filters.country}
                                    options={[{ value: '', label: 'Quốc gia' }, ...COUNTRIES.map(c => ({ value: c.slug, label: c.label }))]}
                                    onValue={(value) => setFilters(prev => ({ ...prev, country: value, page: 1 }))}
                                />
                                <Button
                                    variant="ghost"
                                    onClick={() => setFilters({ search: '', genre: '', country: '', type: '', page: 1 })}
                                >
                                    Xóa bộ lọc
                                </Button>
                            </div>
                        </div>

                        {/* Search Results Grid */}
                        <div className="flex-1 overflow-y-auto p-6 custom-scrollbar">
                            {isSearching ? (
                                <div className="h-full flex items-center justify-center gap-2 text-sm text-ad-muted-foreground">
                                    <Loader2 className="size-4 animate-spin" />
                                    <span>Đang tìm phim</span>
                                </div>
                            ) : searchResults.length === 0 ? (
                                <div className="h-full flex items-center justify-center text-sm text-ad-muted-foreground">
                                    Không có phim khớp bộ lọc
                                </div>
                            ) : (
                                <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                                    {searchResults.map((movie, index) => {
                                        const isSelected = selectedMovies.some(m => m.id === movie.id);
                                        return (
                                            <button
                                                type="button"
                                                key={`${movie.id}-${index}`}
                                                onClick={() => toggleSelect(movie)}
                                                aria-pressed={isSelected}
                                                className="group text-left focus-visible:outline-none"
                                            >
                                                <div className={cn(
                                                    "relative aspect-[2/3] rounded-lg overflow-hidden border bg-ad-muted transition-colors",
                                                    isSelected
                                                        ? "border-ad-primary ring-1 ring-ad-primary"
                                                        : "border-ad-border group-hover:border-ad-ring group-focus-visible:border-ad-ring"
                                                )}>
                                                    <img src={movie.posterUrl} alt={movie.title} className="w-full h-full object-cover" />

                                                    {/* Checkbox overlay */}
                                                    <span className={cn(
                                                        "absolute top-2 right-2 w-5 h-5 rounded-md flex items-center justify-center transition-colors",
                                                        isSelected ? "bg-ad-primary" : "bg-black/60 border border-white/20"
                                                    )}>
                                                        {isSelected && <Check className="w-3.5 h-3.5 text-white" strokeWidth={2} />}
                                                    </span>
                                                </div>
                                                <p className="mt-2 text-sm text-ad-foreground line-clamp-1">{movie.title}</p>
                                                <p className="mt-0.5 text-xs text-ad-muted-foreground">
                                                    <span className="font-admin-mono">{movie.releaseDate?.split('-')[0]}</span>
                                                    {movie.lang && <> · {movie.lang}</>}
                                                </p>
                                            </button>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Right: Selected Draft List (The "Tray") */}
                    <div className="w-80 bg-ad-background/50 flex flex-col overflow-hidden">
                        <div className="h-14 px-5 border-b border-ad-border flex items-center justify-between">
                            <h3 className="text-sm font-medium text-ad-foreground">Đã chọn</h3>
                            <span className="font-admin-mono text-sm tabular-nums text-ad-muted-foreground">{selectedMovies.length}</span>
                        </div>

                        <div className="flex-1 overflow-y-auto p-3 space-y-1 custom-scrollbar">
                            {selectedMovies.length === 0 ? (
                                <div className="h-full flex items-center justify-center text-center px-6 text-sm text-ad-muted-foreground">
                                    Chọn phim ở bên trái để đưa vào danh sách chờ lưu.
                                </div>
                            ) : (
                                selectedMovies.map((movie, index) => (
                                    <div key={`${movie.id}-${index}`} className="flex items-center gap-3 p-2 rounded-lg hover:bg-ad-muted/60 transition-colors">
                                        <div className="w-9 h-[54px] bg-ad-muted border border-ad-border rounded-md overflow-hidden flex-shrink-0">
                                            <img src={movie.posterUrl} alt="" className="w-full h-full object-cover" />
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <p className="text-sm text-ad-foreground truncate">{movie.title}</p>
                                            <p className="mt-0.5 font-admin-mono text-xs text-ad-muted-foreground truncate">{movie.slug}</p>
                                        </div>
                                        <Button
                                            variant="ghost"
                                            size="icon-sm"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                setSelectedMovies(prev => prev.filter(m => m.id !== movie.id));
                                            }}
                                            className="text-ad-muted-foreground hover:bg-ad-destructive/10 hover:text-ad-destructive"
                                            aria-label="Bỏ phim"
                                        >
                                            <Trash2 />
                                        </Button>
                                    </div>
                                ))
                            )}
                        </div>

                        <div className="p-5 border-t border-ad-border space-y-4">
                            {selectedMovies.length > 0 && (
                                <div className="space-y-3">
                                    <p className="text-xs text-ad-muted-foreground leading-5">
                                        Thông tin chi tiết của phim được tự động bổ sung sau khi lưu.
                                    </p>
                                    <Field className="gap-2">
                                        <FieldLabel>Quốc gia (tùy chọn)</FieldLabel>
                                        <OptionSelect
                                            className="w-full"
                                            value={batchCategory}
                                            options={[
                                                { value: '', label: 'Không phân loại' },
                                                { value: 'KOREA', label: 'Hàn Quốc' },
                                                { value: 'CHINA', label: 'Trung Quốc' },
                                                { value: 'USUK', label: 'Âu Mỹ' },
                                            ]}
                                            onValue={setBatchCategory}
                                        />
                                    </Field>
                                </div>
                            )}
                            <Button
                                disabled={selectedMovies.length === 0 || isLoading}
                                onClick={handleBulkSubmit}
                                className="w-full"
                            >
                                {isLoading ? <Loader2 className="animate-spin" /> : <Save />}
                                Lưu {selectedMovies.length} phim
                            </Button>
                        </div>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
}
