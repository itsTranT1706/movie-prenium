'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
    Sidebar,
    SidebarContent,
    SidebarGroup,
    SidebarGroupContent,
    SidebarGroupLabel,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    SidebarRail,
} from '@/features/admin/ui/sidebar';
import { adminNavGroups } from '@/features/admin/config/admin-nav';

/** AdminCN-style sidebar: collapses to an icon rail on desktop, becomes a sheet on mobile. */
export function AdminSidebar() {
    const pathname = usePathname();

    return (
        <Sidebar collapsible="icon" variant="sidebar">
            <SidebarHeader>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton
                            size="lg"
                            tooltip="PhePhim"
                            render={<Link href="/" />}
                            className="gap-2.5 bg-transparent! hover:bg-transparent!"
                        >
                            <img
                                src="/logo-phephim-remake.webp"
                                alt="PhePhim"
                                className="-my-3 h-16 w-auto max-w-none origin-left scale-[1.3] object-contain group-data-[collapsible=icon]:hidden"
                            />
                            <span className="ml-auto text-xs text-ad-muted-foreground">Quản trị</span>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>

            <SidebarContent>
                {adminNavGroups.map((group) => (
                    <SidebarGroup key={group.label}>
                        <SidebarGroupLabel>{group.label}</SidebarGroupLabel>
                        <SidebarGroupContent>
                            <SidebarMenu>
                                {group.items.map((item) => {
                                    const Icon = item.icon;
                                    const isActive = pathname === item.href;
                                    return (
                                        <SidebarMenuItem key={item.href}>
                                            <SidebarMenuButton
                                                tooltip={item.label}
                                                isActive={isActive}
                                                render={<Link href={item.href} />}
                                                className="data-active:bg-ad-primary/10! data-active:text-ad-sidebar-accent-foreground"
                                            >
                                                <Icon />
                                                <span className="min-w-0 flex-1 truncate">{item.label}</span>
                                            </SidebarMenuButton>
                                        </SidebarMenuItem>
                                    );
                                })}
                            </SidebarMenu>
                        </SidebarGroupContent>
                    </SidebarGroup>
                ))}
            </SidebarContent>
            <SidebarRail />
        </Sidebar>
    );
}
