import { type ReactNode } from 'react';
import { cn } from '@/shared/lib/utils';

export interface TabItem<T extends string = string> {
    value: T;
    label: string;
    icon?: ReactNode;
}

interface TabSwitcherProps<T extends string = string> {
    tabs: TabItem<T>[];
    value: T;
    onChange: (value: T) => void;
    /** Extra Tailwind classes on the outer wrapper */
    className?: string;
}

/**
 * TabSwitcher — pill-style tab switcher with a white border container.
 *
 * Design language:
 *  - Container: transparent background + solid white border → blends into any dark bg
 *  - Inactive tab: transparent, label fades to white/60
 *  - Active tab: solid white pill with black text
 *
 * Usage:
 * ```tsx
 * const tabs = [
 *   { value: 'grid',     label: 'Tất cả',   icon: <Grid className="w-3.5 h-3.5" /> },
 *   { value: 'timeline', label: 'Thời gian', icon: <Clock className="w-3.5 h-3.5" /> },
 * ] satisfies TabItem<'grid' | 'timeline'>[];
 *
 * <TabSwitcher tabs={tabs} value={view} onChange={setView} />
 * ```
 */
export function TabSwitcher<T extends string = string>({
    tabs,
    value,
    onChange,
    className = '',
}: TabSwitcherProps<T>) {
    return (
        <div
            className={`inline-flex border border-white bg-transparent p-0.5 rounded-lg select-none ${className}`}
        >
            {tabs.map((tab) => {
                const isActive = tab.value === value;
                return (
                    <button
                        key={tab.value}
                        onClick={() => onChange(tab.value)}
                        className={cn(
                            'flex items-center justify-center flex-1 gap-2 px-4 py-1.5 rounded-md text-sm transition-all duration-300 whitespace-nowrap cursor-pointer',
                            isActive
                                ? 'bg-white text-black font-bold shadow-sm'
                                : 'bg-transparent text-white/60 hover:text-white'
                        )}
                    >
                        {tab.icon}
                        {tab.label}
                    </button>
                );
            })}
        </div>
    );
}
