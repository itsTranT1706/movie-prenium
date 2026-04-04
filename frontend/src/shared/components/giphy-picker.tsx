'use client';

import { useState } from 'react';
import { GiphyFetch } from '@giphy/js-fetch-api';
import { Grid } from '@giphy/react-components';
import { cn } from '@/shared/lib/utils';
import { X } from 'lucide-react';

const gf = new GiphyFetch(process.env.NEXT_PUBLIC_GIPHY_API_KEY || 'asDqhAHzyHownQyFDeIXnUNXok1USLZ4');

interface GiphyPickerProps {
    onSelect: (gif: any, e: any) => void;
    onClose: () => void;
    className?: string;
    width?: number;
}

export const GiphyPicker = ({ onSelect, onClose, className, width = 320 }: GiphyPickerProps) => {
    const [term, setTerm] = useState('');
    
    const fetchGifs = (offset: number) => {
        return term ? gf.search(term, { offset, limit: 10 }) : gf.trending({ offset, limit: 10 });
    };

    return (
        <div className={cn(
            "absolute z-50 h-[400px] bg-[#1a1b1e] border border-white/10 rounded-xl shadow-2xl flex flex-col overflow-hidden animate-in fade-in zoom-in duration-200",
            className
        )} style={{ width }}>
            <div className="p-3 border-b border-white/5 bg-[#111214] flex gap-2">
                <input
                    autoFocus
                    value={term}
                    onChange={(e) => setTerm(e.target.value)}
                    placeholder="Tìm kiếm GIF..."
                    className="flex-1 bg-white/5 border border-white/5 text-white h-9 rounded-lg px-3 text-sm focus:ring-1 focus:ring-white/20 outline-none placeholder:text-zinc-600"
                />
                <button 
                    onClick={onClose} 
                    className="text-gray-400 hover:text-white p-2 h-9 w-9 flex items-center justify-center rounded-lg hover:bg-white/5 transition-colors"
                >
                    <X className="w-4 h-4" />
                </button>
            </div>
            <div className="flex-1 overflow-y-auto p-2 scrollbar-thin scrollbar-thumb-[#2b2d31]">
                <Grid
                    width={width - 20}
                    columns={2}
                    fetchGifs={fetchGifs}
                    key={term}
                    onGifClick={onSelect}
                    noLink
                    hideAttribution
                />
            </div>
            <div className="p-1 bg-[#111214] flex justify-center border-t border-white/5">
                <div className="text-[10px] text-gray-500 font-medium">Powered by GIPHY</div>
            </div>
        </div>
    );
};
