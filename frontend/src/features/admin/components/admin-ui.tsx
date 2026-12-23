'use client';

/**
 * Shared building blocks for the admin console, built on the AdminCN components
 * in features/admin/ui (AdminCN v1.0.0, shadcn/studio, MIT).
 * Screens use these instead of raw class strings so the theme stays in one place.
 */

import React from 'react';
import { cn } from '@/shared/lib/utils';
import { buttonVariants } from '@/features/admin/ui/button';
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/features/admin/ui/card';
import { Badge } from '@/features/admin/ui/badge';
import { Alert, AlertDescription, AlertTitle } from '@/features/admin/ui/alert';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/features/admin/ui/dialog';
import { X } from 'lucide-react';

/** Button styles. `primary` (red) is for the one main action of a screen. */
export const adminButton = {
    primary: buttonVariants({ variant: 'default' }),
    secondary: buttonVariants({ variant: 'outline' }),
    ghost: buttonVariants({ variant: 'ghost' }),
    danger: buttonVariants({ variant: 'destructive' }),
    /** Square 36px button holding one icon. Add aria-label. */
    icon: buttonVariants({ variant: 'ghost', size: 'icon' }),
    /** Small 32px modifier for dense rows and cards: cn(adminButton.secondary, adminButton.sm). */
    sm: 'h-8 gap-1 px-2.5 text-xs',
};

const inputBase =
    'w-full min-w-0 rounded-md border border-ad-input bg-ad-input/30 text-sm text-ad-foreground shadow-xs outline-none transition-[color,box-shadow] placeholder:text-ad-muted-foreground focus-visible:border-ad-ring focus-visible:ring-3 focus-visible:ring-ad-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-ad-destructive';

/** Form control styles matching AdminCN Input / Textarea / Label. */
export const adminField = {
    label: 'mb-2 flex items-center gap-2 text-sm font-medium leading-none text-ad-foreground select-none',
    hint: 'mt-1.5 text-xs text-ad-muted-foreground',
    input: cn(inputBase, 'h-9 px-2.5 py-1'),
    textarea: cn(inputBase, 'min-h-16 px-2.5 py-2 leading-6 resize-y'),
    select: cn(inputBase, 'h-9 px-2.5 pr-8 appearance-none bg-[length:16px] bg-[right_0.5rem_center] bg-no-repeat', "bg-[url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23a1a1a1' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")]"),
    checkbox: 'size-4 rounded-[4px] accent-[#e50914]',
};

/** Surface styles matching AdminCN Card / Table. */
export const adminSurface = {
    panel: 'rounded-xl bg-ad-card text-ad-card-foreground ring-1 ring-ad-foreground/10 shadow-xs',
    raised: 'rounded-lg bg-ad-muted/50 ring-1 ring-ad-foreground/10',
    tableHead: 'h-10 px-4 text-left align-middle text-sm font-medium whitespace-nowrap text-ad-muted-foreground border-b',
    tableCell: 'px-4 py-3 align-middle text-sm text-ad-foreground border-b',
    row: 'transition-colors hover:bg-ad-muted/50',
    mono: 'font-admin-mono tabular-nums',
};

export function AdminPageHeader({
    title,
    description,
    actions,
}: {
    title: string;
    description?: React.ReactNode;
    actions?: React.ReactNode;
}) {
    return (
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="min-w-0">
                <h1 className="text-2xl font-semibold tracking-tight text-ad-foreground">{title}</h1>
                {description && <p className="mt-1.5 max-w-2xl text-sm text-ad-muted-foreground">{description}</p>}
            </div>
            {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
        </div>
    );
}

export function AdminPanel({
    title,
    description,
    actions,
    className,
    bodyClassName,
    children,
}: {
    title?: React.ReactNode;
    description?: React.ReactNode;
    actions?: React.ReactNode;
    className?: string;
    bodyClassName?: string;
    children: React.ReactNode;
}) {
    return (
        <Card className={className}>
            {(title || actions) && (
                <CardHeader>
                    {title && <CardTitle>{title}</CardTitle>}
                    {description && <CardDescription>{description}</CardDescription>}
                    {actions && <CardAction className="flex items-center gap-2">{actions}</CardAction>}
                </CardHeader>
            )}
            <CardContent className={bodyClassName}>{children}</CardContent>
        </Card>
    );
}

export type AdminTone = 'positive' | 'negative' | 'running' | 'neutral';

const toneDot: Record<AdminTone, string> = {
    positive: 'bg-emerald-500',
    negative: 'bg-ad-destructive',
    running: 'bg-ad-primary',
    neutral: 'bg-ad-muted-foreground',
};

const toneText: Record<AdminTone, string> = {
    positive: 'text-emerald-500',
    negative: 'text-ad-destructive',
    running: 'text-ad-primary',
    neutral: 'text-ad-muted-foreground',
};

const toneBadge: Record<AdminTone, string> = {
    positive: 'bg-emerald-500/10 text-emerald-400',
    negative: 'bg-ad-destructive/15 text-ad-destructive',
    running: 'bg-ad-primary/15 text-red-400',
    neutral: 'bg-ad-secondary text-ad-secondary-foreground',
};

/** Small status dot. "running" marks things live right now. */
export function StatusDot({ tone, className }: { tone: AdminTone; className?: string }) {
    return <span className={cn('inline-block size-1.5 shrink-0 rounded-full', toneDot[tone], className)} aria-hidden />;
}

/** Status badge in the AdminCN style: soft tinted pill with a dot. */
export function StatusLabel({ tone, children }: { tone: AdminTone; children: React.ReactNode }) {
    return (
        <Badge variant="secondary" className={cn('gap-1.5 font-normal', toneBadge[tone])}>
            <StatusDot tone={tone} />
            {children}
        </Badge>
    );
}

/** Inline message for results and errors (AdminCN Alert). */
export function AdminNotice({
    tone,
    title,
    children,
    onClose,
}: {
    tone: AdminTone;
    title?: React.ReactNode;
    children?: React.ReactNode;
    onClose?: () => void;
}) {
    return (
        <Alert variant={tone === 'negative' ? 'destructive' : 'default'} className="relative pr-10">
            {/* Alert lays out a leading <svg> as its icon column, so the dot is drawn as svg. */}
            <svg viewBox="0 0 8 8" aria-hidden className={cn('size-2! translate-y-1.5', toneText[tone])}>
                <circle cx="4" cy="4" r="4" fill="currentColor" />
            </svg>
            {title && <AlertTitle>{title}</AlertTitle>}
            {children && <AlertDescription>{children}</AlertDescription>}
            {onClose && (
                <button
                    onClick={onClose}
                    className={cn(buttonVariants({ variant: 'ghost', size: 'icon-sm' }), 'absolute top-2 right-2')}
                    aria-label="Đóng"
                >
                    <X />
                </button>
            )}
        </Alert>
    );
}

export function AdminEmpty({ title, description, action }: { title: string; description?: string; action?: React.ReactNode }) {
    return (
        <div className="flex flex-col items-center justify-center gap-1 rounded-xl border border-dashed px-6 py-14 text-center">
            <p className="text-sm font-medium text-ad-foreground">{title}</p>
            {description && <p className="max-w-sm text-sm text-ad-muted-foreground">{description}</p>}
            {action && <div className="mt-4">{action}</div>}
        </div>
    );
}

/** Figure with label and caption (AdminCN statistics card body). */
export function AdminStat({ label, value, caption }: { label: string; value: React.ReactNode; caption?: React.ReactNode }) {
    return (
        <div className="min-w-0">
            <p className="truncate text-sm text-ad-muted-foreground">{label}</p>
            <p className="mt-2 font-admin-mono text-2xl leading-none font-semibold tabular-nums text-ad-foreground">{value}</p>
            {caption && <p className="mt-2 text-xs text-ad-muted-foreground">{caption}</p>}
        </div>
    );
}

/** Modal on AdminCN Dialog. Escape and the overlay close it through onClose. */
export function AdminModal({
    open,
    onClose,
    title,
    description,
    footer,
    size = 'md',
    children,
}: {
    open: boolean;
    onClose: () => void;
    title: React.ReactNode;
    description?: React.ReactNode;
    footer?: React.ReactNode;
    size?: 'sm' | 'md' | 'lg' | 'xl';
    children: React.ReactNode;
}) {
    const width = { sm: 'sm:max-w-md', md: 'sm:max-w-xl', lg: 'sm:max-w-3xl', xl: 'sm:max-w-5xl' }[size];

    return (
        <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
            <DialogContent className={cn('flex max-h-[90dvh] flex-col gap-0 p-0', width)}>
                <DialogHeader className="border-b px-6 pt-5 pb-4 pr-12">
                    <DialogTitle>{title}</DialogTitle>
                    {description && <DialogDescription>{description}</DialogDescription>}
                </DialogHeader>
                <div className="custom-scrollbar flex-1 overflow-y-auto px-6 py-5">{children}</div>
                {footer && <DialogFooter className="border-t px-6 py-4">{footer}</DialogFooter>}
            </DialogContent>
        </Dialog>
    );
}
