'use client';

import { useState } from 'react';
import { Loader2, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { apiClient } from '@/shared/lib/api';
import { AdminModal, AdminNotice } from '@/features/admin/components/admin-ui';
import { Button } from '@/features/admin/ui/button';
import { Input } from '@/features/admin/ui/input';
import { exclusiveAdminService, type CatalogMovie, type CmsMovieItem } from '../api/exclusive-admin.service';

interface LinkMovieModalProps {
    /** Remount it (by key) for another movie. */
    item: CmsMovieItem;
    onClose: () => void;
    onLinked: () => void;
}

function MovieRow({ movie, note, disabled, onPick }: { movie: CatalogMovie; note?: string; disabled: boolean; onPick: () => void }) {
    return (
        <li className="flex items-center gap-3 py-2">
            <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-ad-foreground">
                    {movie.title}
                    {movie.year ? ` (${movie.year})` : ''}
                </p>
                <p className="truncate font-admin-mono text-xs text-ad-muted-foreground">{note ? `${note} · ${movie.slug}` : movie.slug}</p>
            </div>
            <Button size="sm" variant="outline" disabled={disabled} onClick={onPick}>
                Chọn phim này
            </Button>
        </li>
    );
}

/** Picks the catalog movie a CMS movie belongs to, or adds a new one. Also moves an existing link to another movie. */
export function LinkMovieModal({ item, onClose, onLinked }: LinkMovieModalProps) {
    const [query, setQuery] = useState(item.name);
    const [found, setFound] = useState<CatalogMovie[] | null>(null);
    const [searching, setSearching] = useState(false);
    const [saving, setSaving] = useState(false);
    const [duplicates, setDuplicates] = useState<{ movies: CatalogMovie[]; canCreateAnyway: boolean } | null>(null);
    const { link, suggestion } = item;

    const search = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!query.trim()) return;
        setSearching(true);
        const response = await apiClient.searchMovies(query.trim());
        setSearching(false);
        if (!response.success) return void toast.error('Không tìm được phim: ' + response.error);
        setFound(((response.data?.items || []) as CatalogMovie[]).slice(0, 10));
    };

    const save = async (choice: { movieId?: string; createAnyway?: boolean }) => {
        setSaving(true);
        const response = link
            ? await exclusiveAdminService.update(link.id, { movieId: choice.movieId })
            : await exclusiveAdminService.link({ cmsMovieId: item.id, ...choice });
        setSaving(false);
        if (response.success) {
            toast.success('Đã liên kết phim');
            return onLinked();
        }
        if (response.code === 'MOVIE_EXISTS') setDuplicates(response.body);
        else toast.error(response.error || 'Không liên kết được phim');
    };

    return (
        <AdminModal
            open
            onClose={onClose}
            title={link ? 'Đổi phim liên kết' : 'Liên kết phim'}
            description={`${item.name}${item.year ? ` (${item.year})` : ''} trong CMS là phim nào trên web?`}
        >
            <div className="space-y-6">
                {duplicates && (
                    <AdminNotice tone="negative" title="Danh mục đã có phim này">
                        <ul className="divide-y">
                            {duplicates.movies.map((m) => <MovieRow key={m.id} movie={m} disabled={saving} onPick={() => save({ movieId: m.id })} />)}
                        </ul>
                        {duplicates.canCreateAnyway && (
                            <Button size="sm" variant="outline" className="mt-2" disabled={saving} onClick={() => save({ createAnyway: true })}>
                                Vẫn tạo phim mới (phần khác của bộ này)
                            </Button>
                        )}
                    </AdminNotice>
                )}

                {suggestion && !duplicates && (
                    <ul><MovieRow movie={suggestion} note="Gợi ý" disabled={saving} onPick={() => save({ movieId: suggestion.id })} /></ul>
                )}

                <div>
                    <form onSubmit={search} className="flex gap-2">
                        <Input aria-label="Tìm trong danh mục" placeholder="Tìm trong danh mục" value={query} onChange={(e) => setQuery(e.target.value)} />
                        <Button type="submit" variant="outline" disabled={searching}>
                            {searching && <Loader2 className="animate-spin" />}
                            Tìm
                        </Button>
                    </form>
                    {found && (found.length ? (
                        <ul className="mt-2 divide-y">
                            {found.map((m) => <MovieRow key={m.id} movie={m} disabled={saving} onPick={() => save({ movieId: m.id })} />)}
                        </ul>
                    ) : (
                        <p className="mt-3 text-sm text-ad-muted-foreground">Không có phim khớp trong danh mục.</p>
                    ))}
                </div>

                {!link && !duplicates && (
                    <div className="border-t pt-4">
                        <p className="mb-3 text-sm text-ad-muted-foreground">Phim chưa có trên web? Tạo phim mới từ thông tin và ảnh trong CMS.</p>
                        <Button disabled={saving} onClick={() => save({})}>
                            {saving ? <Loader2 className="animate-spin" /> : <Plus />}
                            Tạo phim mới
                        </Button>
                    </div>
                )}
            </div>
        </AdminModal>
    );
}
