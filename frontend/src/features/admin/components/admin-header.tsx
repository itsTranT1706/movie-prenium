'use client';

import { Fragment } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ExternalLink, LogOut } from 'lucide-react';
import { useAuth } from '@/features/auth';
import { adminBreadcrumbs } from '@/features/admin/config/admin-nav';
import { Avatar, AvatarFallback, AvatarImage } from '@/features/admin/ui/avatar';
import {
    Breadcrumb,
    BreadcrumbItem,
    BreadcrumbLink,
    BreadcrumbList,
    BreadcrumbPage,
    BreadcrumbSeparator,
} from '@/features/admin/ui/breadcrumb';
import { Button } from '@/features/admin/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuGroup,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/features/admin/ui/dropdown-menu';
import { Separator } from '@/features/admin/ui/separator';
import { SidebarTrigger } from '@/features/admin/ui/sidebar';

function ProfileDropdown() {
    const { user, logout } = useAuth();
    const initials = user?.name?.[0]?.toUpperCase() ?? 'A';

    return (
        <DropdownMenu>
            <DropdownMenuTrigger
                render={<Button variant="ghost" size="icon" className="rounded-full hover:bg-transparent" aria-label="Tài khoản" />}
            >
                <Avatar>
                    {user?.avatar && <AvatarImage src={user.avatar} alt={user.name} />}
                    <AvatarFallback>{initials}</AvatarFallback>
                </Avatar>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-60">
                <DropdownMenuGroup>
                    <DropdownMenuLabel className="flex items-center gap-3 px-2 py-2.5 font-normal">
                        <Avatar className="size-9">
                            {user?.avatar && <AvatarImage src={user.avatar} alt={user.name} />}
                            <AvatarFallback>{initials}</AvatarFallback>
                        </Avatar>
                        <div className="flex min-w-0 flex-1 flex-col items-start">
                            <span className="truncate text-sm font-medium text-ad-foreground">{user?.name}</span>
                            <span className="truncate text-xs text-ad-muted-foreground">{user?.email ?? 'Quản trị viên'}</span>
                        </div>
                    </DropdownMenuLabel>
                </DropdownMenuGroup>
                <DropdownMenuSeparator />
                <DropdownMenuGroup>
                    <DropdownMenuItem render={<Link href="/" target="_blank" />}>
                        <ExternalLink />
                        <span>Mở trang chủ</span>
                    </DropdownMenuItem>
                </DropdownMenuGroup>
                <DropdownMenuSeparator />
                <DropdownMenuGroup>
                    <DropdownMenuItem variant="destructive" onClick={() => logout()}>
                        <LogOut />
                        <span>Đăng xuất</span>
                    </DropdownMenuItem>
                </DropdownMenuGroup>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}

export function AdminHeader() {
    const pathname = usePathname();
    const trail = adminBreadcrumbs(pathname);

    return (
        <header className="sticky top-0 z-40 border-b bg-ad-card">
            <div className="mx-auto flex max-w-360 items-center justify-between gap-6 px-4 py-2 sm:px-6">
                <div className="flex min-w-0 items-center gap-4">
                    <SidebarTrigger className="[&_svg]:size-5!" />
                    <Separator orientation="vertical" className="hidden h-4! data-vertical:self-center sm:block" />
                    <Breadcrumb className="hidden sm:block">
                        <BreadcrumbList>
                            {trail.map((crumb, index) => {
                                const isLast = index === trail.length - 1;
                                return (
                                    <Fragment key={crumb.href}>
                                        <BreadcrumbItem>
                                            {isLast ? (
                                                <BreadcrumbPage>{crumb.label}</BreadcrumbPage>
                                            ) : (
                                                <BreadcrumbLink href={crumb.href}>{crumb.label}</BreadcrumbLink>
                                            )}
                                        </BreadcrumbItem>
                                        {!isLast && <BreadcrumbSeparator />}
                                    </Fragment>
                                );
                            })}
                        </BreadcrumbList>
                    </Breadcrumb>
                </div>
                <div className="flex items-center gap-1.5">
                    <Button variant="ghost" size="sm" nativeButton={false} render={<Link href="/" target="_blank" />} className="max-sm:hidden">
                        <ExternalLink />
                        Trang chủ
                    </Button>
                    <ProfileDropdown />
                </div>
            </div>
        </header>
    );
}
