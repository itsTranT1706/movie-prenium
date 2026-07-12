'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Search, Building2 } from 'lucide-react';
import { SimplePagination } from '@/features/movies';

interface ProductionCompany {
    id: string;
    externalId: string;
    name: string;
    logoUrl: string | null;
    originCountry: string | null;
}

export function ProducerTab({ initialCompanies, currentPage, totalPages, initialSearch }: any) {
    const router = useRouter();
    const [searchQuery, setSearchQuery] = useState(initialSearch || '');

    const handleSearchSubmit = (e?: React.FormEvent) => {
        if (e) e.preventDefault();
        
        if (searchQuery.trim()) {
            router.push(`/cast-crew/producers/page/1?search=${encodeURIComponent(searchQuery)}`);
        } else {
            router.push(`/cast-crew/producers/page/1`);
        }
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            handleSearchSubmit();
        }
    };

    const handlePageChange = (page: number) => {
        if (initialSearch) {
            router.push(`/cast-crew/producers/page/${page}?search=${encodeURIComponent(initialSearch)}`);
        } else {
            router.push(`/cast-crew/producers/page/${page}`);
        }
    };

    return (
        <div className="animate-in fade-in duration-500">
            {/* Search Bar & Section Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-10 border-b border-zinc-900 pb-8">
                <div>
                    <h2 className="text-2xl font-black text-white mb-2">Hãng Sản Xuất</h2>
                    <p className="text-zinc-500 text-xs">
                        {initialSearch ? `Kết quả tìm kiếm cho "${initialSearch}"` : 'Danh sách các hãng sản xuất và nhà phân phối'}
                    </p>
                </div>

                <form 
                    onSubmit={handleSearchSubmit}
                    className="w-full md:w-96 flex items-center bg-[#121214] border border-white/20 rounded-lg overflow-hidden focus-within:border-white/40 transition-colors group"
                >
                    <div className="flex-1 relative flex items-center">
                        <Search className="absolute left-3.5 w-[18px] h-[18px] text-zinc-400" />
                        <input
                            type="text"
                            placeholder="Tìm kiếm hãng sản xuất..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            onKeyDown={handleKeyDown}
                            className="w-full bg-transparent py-2.5 pl-10 pr-3 text-white placeholder-zinc-500 text-[14px] focus:outline-none"
                        />
                    </div>
                    <div className="w-[1px] self-stretch bg-white/20" />
                    <button 
                        type="submit"
                        className="bg-[#242426] hover:bg-[#2c2c2e] text-white px-5 py-2.5 font-bold text-[14px] transition-colors shrink-0 whitespace-nowrap"
                    >
                        Tìm kiếm
                    </button>
                </form>
            </div>

            {/* Grid List Content */}
            {!initialCompanies || initialCompanies.length === 0 ? (
                <div className="text-center py-20 bg-zinc-950/20 border border-zinc-900/50 rounded-xl">
                    <p className="text-zinc-500 text-sm">Không tìm thấy hãng sản xuất nào khớp với tìm kiếm.</p>
                </div>
            ) : (
                <>
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-6">
                        {initialCompanies.map((company: ProductionCompany) => (
                            <Link 
                                key={company.id} 
                                href={`/production-companies/${company.externalId}`}
                                className="group flex flex-col items-center bg-zinc-900/30 border border-white/10 hover:border-white rounded-lg p-5 transition-all duration-300 hover:-translate-y-1 cursor-pointer"
                            >
                                <div className="w-full aspect-[4/3] relative flex items-center justify-center bg-white rounded border border-white/5 p-4 mb-4 shadow-[0_0_15px_rgba(255,255,255,0.05)] transition-all group-hover:shadow-[0_0_20px_rgba(255,255,255,0.15)]">
                                    {company.logoUrl ? (
                                        <img
                                            src={company.logoUrl}
                                            alt={company.name}
                                            className="w-full h-full object-contain filter transition-all group-hover:scale-105"
                                        />
                                    ) : (
                                        <Building2 className="w-12 h-12 text-zinc-300 group-hover:text-zinc-500 transition-colors" />
                                    )}
                                </div>
                                <h3 className="font-bold text-center text-sm text-white group-hover:text-red-500 transition-colors line-clamp-2 w-full">
                                    {company.name}
                                </h3>
                                {company.originCountry && (
                                    <span className="text-[10px] bg-zinc-800 text-zinc-400 font-extrabold uppercase tracking-widest px-2 py-0.5 rounded mt-2 border border-white/5 group-hover:border-white/20 transition-all">
                                        {company.originCountry}
                                    </span>
                                )}
                            </Link>
                        ))}
                    </div>

                    <div className="mt-12">
                        <SimplePagination
                            currentPage={currentPage}
                            totalPages={totalPages}
                            onPageChange={handlePageChange}
                        />
                    </div>
                </>
            )}
        </div>
    );
}
