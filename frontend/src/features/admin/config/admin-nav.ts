import {
    Activity,
    BarChart3,
    BellRing,
    Clapperboard,
    Crown,
    FileText,
    Flag,
    FolderTree,
    Images,
    LayoutDashboard,
    PenTool,
    Settings,
    SkipForward,
    Subtitles,
    UserRoundSearch,
    Users,
    type LucideIcon,
} from 'lucide-react';

export interface AdminNavItem {
    label: string;
    href: string;
    icon: LucideIcon;
}

export interface AdminNavGroup {
    label: string;
    items: AdminNavItem[];
}

export const adminNavGroups: AdminNavGroup[] = [
    {
        label: 'Hệ thống',
        items: [
            { label: 'Tổng quan', href: '/admin', icon: LayoutDashboard },
            { label: 'Thống kê', href: '/admin/analytics', icon: BarChart3 },
        ],
    },
    {
        label: 'Quản lý phim',
        items: [
            { label: 'Danh sách phim', href: '/admin/curated', icon: Clapperboard },
            { label: 'Phim đặc quyền', href: '/admin/exclusive', icon: Crown },
            { label: 'Banner chính', href: '/admin/banners', icon: Images },
            { label: 'Phụ đề', href: '/admin/subtitles', icon: Subtitles },
            { label: 'Đồng bộ diễn viên', href: '/admin/actor-sync', icon: UserRoundSearch },
            { label: 'Skip intro', href: '/admin/skip-intro', icon: SkipForward },
        ],
    },
    {
        label: 'Tương tác',
        items: [
            { label: 'Danh sách review', href: '/admin/reviews', icon: FileText },
            { label: 'Viết review', href: '/admin/reviews/new', icon: PenTool },
            { label: 'Chuyên mục', href: '/admin/reviews/categories', icon: FolderTree },
            { label: 'Báo cáo lỗi', href: '/admin/reports', icon: Flag },
        ],
    },
    {
        label: 'Vận hành',
        items: [
            { label: 'Người dùng', href: '/admin/users', icon: Users },
            { label: 'Gửi thông báo', href: '/admin/notifications', icon: BellRing },
            { label: 'Cron job', href: '/admin/cron-logs', icon: Activity },
            { label: 'Cài đặt', href: '/admin/settings', icon: Settings },
        ],
    },
];

/** Extra breadcrumb labels for routes that are not in the sidebar. */
const extraLabels: Record<string, string> = {
    '/admin/theater': 'Phim rạp',
};

const labelByHref = new Map<string, string>([
    ...adminNavGroups.flatMap((g) => g.items.map((i) => [i.href, i.label] as [string, string])),
    ...Object.entries(extraLabels),
]);

/** Breadcrumb trail for an admin pathname, e.g. /admin/reviews/new → Quản trị › Danh sách review › Viết review. */
export function adminBreadcrumbs(pathname: string): { label: string; href: string }[] {
    const segments = pathname.split('/').filter(Boolean);
    const trail: { label: string; href: string }[] = [];
    for (let i = 0; i < segments.length; i++) {
        const href = '/' + segments.slice(0, i + 1).join('/');
        if (href === '/admin') {
            trail.push({ label: 'Quản trị', href });
            continue;
        }
        const known = labelByHref.get(href);
        if (known) trail.push({ label: known, href });
        else if (i === segments.length - 1) trail.push({ label: i > 2 ? 'Chỉnh sửa' : decodeURIComponent(segments[i]), href });
    }
    return trail;
}
