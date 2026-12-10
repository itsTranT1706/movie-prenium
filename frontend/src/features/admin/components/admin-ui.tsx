'use client';

/**
 * Shared building blocks for the admin console.
 * Tokens live in app/globals.css (@theme, --color-admin-*).
 * Design pass based on unslop by Damir Sokolovsky (@heydamir), CC BY 4.0.
 */

import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { cn } from '@/shared/lib/utils';

const focusRing =
    'focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-admin-secondary focus-visible:ring-offset-0';

const buttonBase = cn(
    'inline-flex items-center justify-center gap-2 h-9 px-4 rounded-lg text-sm font-medium whitespace-nowrap',
    'transition-[background-color,color,border-color,transform] duration-150 ease-admin active:scale-[0.98]',
    'disabled:opacity-50 disabled:pointer-events-none',
    focusRing
);

/** Button styles. The primary (red) button is for the one main action of a screen. */
export const adminButton = {
    primary: cn(buttonBase, 'bg-admin-accent text-white hover:bg-admin-accent-hover'),
    secondary: cn(
        buttonBase,
        'bg-admin-raised border border-admin-line text-admin-text hover:bg-[#2a2a2d] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]'
    ),
    ghost: cn(buttonBase, 'text-admin-secondary hover:text-admin-text hover:bg-admin-raised'),
    danger: cn(buttonBase, 'bg-admin-raised border border-admin-line text-admin-negative hover:bg-admin-negative/10'),
    /** Square 36px button holding one icon. Add aria-label. */
    icon: cn(
        'inline-flex items-center justify-center w-9 h-9 rounded-lg text-admin-muted hover:text-admin-text hover:bg-admin-raised',
        'transition-colors duration-150 ease-admin disabled:opacity-50 disabled:pointer-events-none',
        focusRing
    ),
    /** Small 32px variant for dense rows and cards. */
    sm: 'h-8 px-3 text-xs',
};

/** Form controls. */
export const adminField = {
    label: 'block text-sm text-admin-secondary mb-2',
    hint: 'mt-1.5 text-xs text-admin-muted',
    input: cn(
        'w-full h-9 px-3 rounded-lg bg-admin-card border border-admin-line text-sm text-admin-text placeholder:text-admin-muted',
        'focus:outline-none focus:border-admin-secondary/50 focus:bg-admin-raised transition-colors duration-150 ease-admin',
        'disabled:opacity-50'
    ),
    textarea: cn(
        'w-full px-3 py-2 rounded-lg bg-admin-card border border-admin-line text-sm text-admin-text placeholder:text-admin-muted leading-6',
        'focus:outline-none focus:border-admin-secondary/50 focus:bg-admin-raised transition-colors duration-150 ease-admin resize-y'
    ),
    select: cn(
        'w-full h-9 px-3 rounded-lg bg-admin-card border border-admin-line text-sm text-admin-text',
        'focus:outline-none focus:border-admin-secondary/50 transition-colors duration-150 ease-admin'
    ),
    checkbox: 'w-4 h-4 rounded accent-[#e50914]',
};

/** Surfaces. */
export const adminSurface = {
    panel: 'bg-admin-card border border-admin-line rounded-2xl',
    raised: 'bg-admin-raised border border-admin-line rounded-xl',
    tableHead: 'text-left text-xs font-normal text-admin-muted h-10 px-4 border-b border-admin-line',
    tableCell: 'px-4 py-3 text-sm text-admin-secondary border-b border-admin-line',
    row: 'hover:bg-admin-raised/60 transition-colors duration-150 ease-admin',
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
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="min-w-0">
                <h1 className="text-[28px] leading-tight font-medium text-admin-text">{title}</h1>
                {description && <p className="mt-2 text-sm text-admin-secondary max-w-2xl">{description}</p>}
            </div>
            {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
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
        <section className={cn(adminSurface.panel, className)}>
            {(title || actions) && (
                <div className="flex items-start justify-between gap-4 px-6 pt-5">
                    <div className="min-w-0">
                        {title && <h2 className="text-base font-medium text-admin-text">{title}</h2>}
                        {description && <p className="mt-1 text-sm text-admin-muted">{description}</p>}
                    </div>
                    {actions && <div className="flex items-center gap-2 shrink-0">{actions}</div>}
                </div>
            )}
            <div className={cn('p-6', (title || actions) && 'pt-4', bodyClassName)}>{children}</div>
        </section>
    );
}

export type AdminTone = 'positive' | 'negative' | 'running' | 'neutral';

const toneDot: Record<AdminTone, string> = {
    positive: 'bg-admin-positive',
    negative: 'bg-admin-negative',
    running: 'bg-admin-accent',
    neutral: 'bg-admin-muted',
};

/** Small status dot. "running" is the red tally light: only for things live right now. */
export function StatusDot({ tone, className }: { tone: AdminTone; className?: string }) {
    return <span className={cn('inline-block w-1.5 h-1.5 rounded-full shrink-0', toneDot[tone], className)} aria-hidden />;
}

/** Quiet status label: dot + text, no filled pill. */
export function StatusLabel({ tone, children }: { tone: AdminTone; children: React.ReactNode }) {
    return (
        <span className="inline-flex items-center gap-2 text-sm text-admin-secondary">
            <StatusDot tone={tone} />
            {children}
        </span>
    );
}

/** Inline message for results and errors. */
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
        <div className={cn(adminSurface.raised, 'flex items-start gap-3 px-4 py-3')} role={tone === 'negative' ? 'alert' : 'status'}>
            <StatusDot tone={tone} className="mt-[7px]" />
            <div className="flex-1 min-w-0 text-sm">
                {title && <p className="text-admin-text">{title}</p>}
                {children && <div className={cn('text-admin-secondary', title && 'mt-1')}>{children}</div>}
            </div>
            {onClose && (
                <button onClick={onClose} className={cn(adminButton.icon, 'w-7 h-7 -mr-1')} aria-label="Đóng">
                    <X className="w-4 h-4" strokeWidth={1.5} />
                </button>
            )}
        </div>
    );
}

export function AdminEmpty({ title, description, action }: { title: string; description?: string; action?: React.ReactNode }) {
    return (
        <div className="flex flex-col items-center justify-center text-center gap-1 px-6 py-14 rounded-xl border border-dashed border-admin-line">
            <p className="text-sm text-admin-secondary">{title}</p>
            {description && <p className="text-sm text-admin-muted max-w-sm">{description}</p>}
            {action && <div className="mt-4">{action}</div>}
        </div>
    );
}

/** Figure with label and caption, for summary rows. */
export function AdminStat({ label, value, caption }: { label: string; value: React.ReactNode; caption?: React.ReactNode }) {
    return (
        <div className="min-w-0">
            <p className="text-sm text-admin-secondary truncate">{label}</p>
            <p className="mt-2 font-admin-mono text-2xl leading-none font-medium tabular-nums text-admin-text">{value}</p>
            {caption && <p className="mt-2 text-xs text-admin-muted">{caption}</p>}
        </div>
    );
}

/**
 * Modal shell: dim overlay, centred panel, header with close, scrollable body, optional footer.
 * Escape closes it.
 */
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
    useEffect(() => {
        if (!open) return;
        const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [open, onClose]);

    if (!open) return null;

    const width = { sm: 'max-w-md', md: 'max-w-xl', lg: 'max-w-3xl', xl: 'max-w-5xl' }[size];

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/70 admin-fade-in" onClick={onClose} />
            <div
                role="dialog"
                aria-modal="true"
                className={cn(
                    'relative w-full max-h-[90dvh] flex flex-col bg-admin-card border border-admin-line rounded-2xl shadow-[0_24px_64px_rgba(0,0,0,0.5)] admin-rise-in',
                    width
                )}
            >
                <div className="flex items-start justify-between gap-4 px-6 pt-5 pb-4 border-b border-admin-line">
                    <div className="min-w-0">
                        <h2 className="text-base font-medium text-admin-text">{title}</h2>
                        {description && <p className="mt-1 text-sm text-admin-muted">{description}</p>}
                    </div>
                    <button onClick={onClose} className={cn(adminButton.icon, '-mr-2')} aria-label="Đóng">
                        <X className="w-[18px] h-[18px]" strokeWidth={1.5} />
                    </button>
                </div>
                <div className="flex-1 overflow-y-auto custom-scrollbar px-6 py-5">{children}</div>
                {footer && (
                    <div className="flex items-center justify-end gap-2 px-6 py-4 border-t border-admin-line">{footer}</div>
                )}
            </div>
        </div>
    );
}
