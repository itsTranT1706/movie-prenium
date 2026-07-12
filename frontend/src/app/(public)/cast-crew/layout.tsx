'use client';

import React from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { StageSpotlight, TabSwitcher, type TabItem } from '@/shared/components/ui';
import { Users, Building2 } from 'lucide-react';

const TABS = [
    { value: 'actors', label: 'Diễn Viên', icon: <Users className="w-4 h-4" /> },
    { value: 'producers', label: 'Nhà Sản Xuất', icon: <Building2 className="w-4 h-4" /> },
] satisfies TabItem<'actors' | 'producers'>[];

export default function CastCrewLayout({ children }: { children: React.ReactNode }) {
    const pathname = usePathname();
    const router = useRouter();
    
    // Determine active tab based on URL
    const activeTab = pathname.includes('/producers') ? 'producers' : 'actors';

    const handleTabChange = (value: string) => {
        router.push(`/cast-crew/${value}/page/1`);
    };

    return (
        <div className="min-h-screen bg-[#0a0a0a] text-white pt-32 relative overflow-hidden pb-16">
            <StageSpotlight color={activeTab === 'actors' ? "purple" : "red"} intensity="low" />

            <div className="container mx-auto px-4 md:px-12 max-w-7xl relative z-10">
                {/* Header & Tab Switcher */}
                <div className="flex flex-col items-center mb-12">
                    <TabSwitcher 
                        tabs={TABS} 
                        value={activeTab} 
                        onChange={handleTabChange} 
                        className="w-full max-w-md mx-auto"
                    />
                </div>

                {/* Tab Content */}
                <div className="mt-8 relative min-h-[500px]">
                    {children}
                </div>
            </div>
        </div>
    );
}
