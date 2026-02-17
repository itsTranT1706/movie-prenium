'use client';

import React, { useState } from 'react';
import { GiphyFetch } from '@giphy/js-fetch-api';
import { Grid } from '@giphy/react-components';
import { Input } from './ui/input';
import { Search } from 'lucide-react';

const gf = new GiphyFetch(process.env.NEXT_PUBLIC_GIPHY_API_KEY || 'asDqhAHzyHownQyFDeIXnUNXok1USLZ4');

interface GiphyPickerProps {
    onGifSelect: (gif: any, e: React.SyntheticEvent<HTMLElement, Event>) => void;
}

export const GiphyPicker = ({ onGifSelect }: GiphyPickerProps) => {
    const [searchTerm, setSearchTerm] = useState('');

    const fetchGifs = (offset: number) => {
        if (searchTerm) {
            return gf.search(searchTerm, { offset, limit: 10 });
        }
        return gf.trending({ offset, limit: 10 });
    };

    return (
        <div className="w-[320px] h-[400px] bg-[#1a1b1e] border border-[#2b2d31] rounded-xl shadow-2xl flex flex-col overflow-hidden">
            <div className="p-3 border-b border-[#2b2d31] bg-[#111214]">
                <div className="relative">
                    <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-gray-500" />
                    <Input
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        placeholder="Search GIPHY..."
                        className="pl-9 bg-[#2b2d31] border-none text-white h-9 text-sm focus-visible:ring-1 focus-visible:ring-indigo-500"
                        autoFocus
                    />
                </div>
            </div>
            <div className="flex-1 overflow-y-auto p-2 scrollbar-thin scrollbar-thumb-[#2b2d31] scrollbar-track-transparent">
                <Grid
                    width={300}
                    columns={2}
                    fetchGifs={fetchGifs}
                    key={searchTerm} // Reset grid on search change
                    onGifClick={onGifSelect}
                    noLink
                    hideAttribution
                />
            </div>
            <div className="p-2 bg-[#111214] border-t border-[#2b2d31] flex justify-end">
                <img src="/powered-by-giphy.png" alt="Powered by GIPHY" className="h-4 opacity-50" />
            </div>
        </div>
    );
};
