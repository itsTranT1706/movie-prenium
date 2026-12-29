'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Loader2, Search } from 'lucide-react';
import { toast } from 'sonner';
import { AdminEmpty, AdminModal, AdminPageHeader, StatusLabel } from '@/features/admin/components/admin-ui';
import { Button } from '@/features/admin/ui/button';
import { Card } from '@/features/admin/ui/card';
import { Input } from '@/features/admin/ui/input';
import { Switch } from '@/features/admin/ui/switch';
import { exclusiveAdminService, type CmsMovieItem, type CmsMoviePage } from '../api/exclusive-admin.service';
import { LinkMovieModal } from './link-movie-modal';

export function ExclusiveManagementClient() {
    const [data, setData] = useState<CmsMoviePage | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);
    const [input, setInput] = useState('');
    const [query, setQuery] = useState({ search: '', page: 1 });
    const [linking, setLinking] = useState<CmsMovieItem | null>(null);
    const [removing, setRemoving] = useState<CmsMovieItem | null>(null);
    const [busyId, setBusyId] = useState<string | null>(null);
    const latest = useRef(0);

    const load = useCallback(async () => {
        const call = ++latest.current;
        setLoading(true);
        const response = await exclusiveAdminService.list(query.page, query.search);
        if (call !== latest.current) return;
        setLoading(false);
        setError(response.success ? null : response.error || 'Lỗi không xác định');
        if (response.data) setData(response.data);
    }, [query]);

    useEffect(() => { void load(); }, [load]);

    const change = async (item: CmsMovieItem, run: () => Promise<{ success: boolean; error?: string }>, done: string) => {
        setBusyId(item.id);
        const response = await run();
        if (response.success) {
            toast.success(done);
            await load();
        } else toast.error(response.error || 'Không lưu được thay đổi');
        setBusyId(null);
        return response.success;
    };

    const toggle = (item: CmsMovieItem, isActive: boolean) =>
        change(item, () => exclusiveAdminService.update(item.link!.id, { isActive }), isActive ? 'Đã bật phim' : 'Đã tắt phim');

    const remove = async () => {
        if (removing && (await change(removing, () => exclusiveAdminService.remove(removing.link!.id), 'Đã gỡ liên kết'))) setRemoving(null);
    };

    const totalPages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

    return (
        <div className="space-y-6">
            <AdminPageHeader
                title="Phim đặc quyền"
                description="Chọn phim trong CMS và liên kết với phim trên web. Phim đã có sẵn trên web có thể mất tới 30 phút mới hiện máy chủ PhePhim."
            />

            <Card className="gap-0 py-0">
                <form
                    className="flex gap-2 border-b px-6 py-4"
                    onSubmit={(e) => {
                        e.preventDefault();
                        setQuery({ search: input.trim(), page: 1 });
                    }}
                >
                    <Input className="max-w-sm" aria-label="Tìm phim trong CMS" placeholder="Tìm phim trong CMS" value={input} onChange={(e) => setInput(e.target.value)} />
                    <Button type="submit" variant="outline">
                        <Search />
                        Tìm
                    </Button>
                </form>

                {error ? (
                    <div className="p-6">
                        <AdminEmpty title="Không tải được phim từ CMS" description={error} action={<Button variant="outline" onClick={load}>Thử lại</Button>} />
                    </div>
                ) : !data ? (
                    <div className="flex items-center justify-center gap-3 py-20 text-sm text-ad-muted-foreground">
                        <Loader2 className="size-4 animate-spin" />
                        Đang tải phim từ CMS
                    </div>
                ) : !data.items.length ? (
                    <div className="p-6">
                        <AdminEmpty title="Không có phim nào" description="Chỉ phim có video đã xử lý xong trong CMS mới hiện ở đây." />
                    </div>
                ) : (
                    <ul className={`divide-y ${loading ? 'opacity-60' : ''}`}>
                        {data.items.map((item) => (
                            <li key={item.id} className="flex flex-col gap-3 px-6 py-4 md:flex-row md:items-center">
                                <div className="min-w-0 flex-1">
                                    <p className="truncate text-sm font-medium text-ad-foreground">
                                        {item.name}
                                        {item.year ? ` (${item.year})` : ''}
                                    </p>
                                    <p className="truncate text-xs text-ad-muted-foreground">
                                        {item.hostedEpisodes} tập có video · <span className="font-admin-mono">{item.slug}</span>
                                    </p>
                                </div>

                                {item.link ? (
                                    <div className="flex flex-wrap items-center gap-3">
                                        <a href={`/movies/${item.link.movie.slug}`} target="_blank" rel="noreferrer" className="max-w-[220px] truncate text-sm text-ad-muted-foreground hover:underline">
                                            {item.link.movie.title}
                                        </a>
                                        <StatusLabel tone={item.link.isActive ? 'positive' : 'neutral'}>{item.link.isActive ? 'Đang hiện' : 'Đang tắt'}</StatusLabel>
                                        <Switch
                                            aria-label={`Hiện ${item.name} trên web`}
                                            checked={item.link.isActive}
                                            disabled={busyId === item.id}
                                            onCheckedChange={(checked) => toggle(item, checked)}
                                        />
                                        {item.link.movie.exclusiveOnly && (
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                disabled={busyId === item.id}
                                                onClick={() => change(item, () => exclusiveAdminService.refreshFromCms(item.link!.id), 'Đã cập nhật thông tin từ CMS')}
                                            >
                                                Cập nhật từ CMS
                                            </Button>
                                        )}
                                        <Button size="sm" variant="outline" disabled={busyId === item.id} onClick={() => setLinking(item)}>Đổi phim</Button>
                                        <Button size="sm" variant="ghost" disabled={busyId === item.id} onClick={() => setRemoving(item)}>Gỡ</Button>
                                    </div>
                                ) : (
                                    <Button size="sm" onClick={() => setLinking(item)}>Liên kết</Button>
                                )}
                            </li>
                        ))}
                    </ul>
                )}

                {totalPages > 1 && !error && (
                    <div className="flex items-center justify-end gap-2 border-t px-6 py-3 text-sm text-ad-muted-foreground">
                        Trang {query.page}/{totalPages}
                        <Button size="icon-sm" variant="outline" aria-label="Trang trước" disabled={query.page <= 1} onClick={() => setQuery((q) => ({ ...q, page: q.page - 1 }))}><ChevronLeft /></Button>
                        <Button size="icon-sm" variant="outline" aria-label="Trang sau" disabled={query.page >= totalPages} onClick={() => setQuery((q) => ({ ...q, page: q.page + 1 }))}><ChevronRight /></Button>
                    </div>
                )}
            </Card>

            {linking && (
                <LinkMovieModal
                    key={linking.id}
                    item={linking}
                    onClose={() => setLinking(null)}
                    onLinked={() => {
                        setLinking(null);
                        void load();
                    }}
                />
            )}

            <AdminModal
                open={!!removing}
                onClose={() => setRemoving(null)}
                size="sm"
                title="Gỡ liên kết?"
                footer={
                    <>
                        <Button variant="outline" onClick={() => setRemoving(null)}>Hủy</Button>
                        <Button variant="destructive" disabled={!!busyId} onClick={remove}>Gỡ liên kết</Button>
                    </>
                }
            >
                <p className="text-sm text-ad-muted-foreground">
                    {removing?.name} sẽ không còn máy chủ PhePhim. Nếu phim không có nguồn nào khác, phim cũng bị ẩn khỏi web cho tới khi được liên kết lại. Video trong CMS vẫn còn.
                </p>
            </AdminModal>
        </div>
    );
}
