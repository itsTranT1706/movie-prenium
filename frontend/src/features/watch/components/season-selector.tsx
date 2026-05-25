import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown, Check } from 'lucide-react';
import { cn } from '@/shared/lib/utils';

interface Season {
    id: string;
    name: string;
    episodes?: any[];
    [key: string]: any;
}

interface SeasonSelectorProps {
    seasons: Season[];
    selectedSeasonId: string;
    onSelect: (id: string) => void;
}

export function SeasonSelector({ seasons, selectedSeasonId, onSelect }: SeasonSelectorProps) {
    const [isOpen, setIsOpen] = useState(false);
    const containerRef = useRef<HTMLDivElement>(null);

    const selectedSeason = seasons.find(s => s.id === selectedSeasonId);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    return (
        <div className="relative shrink-0" ref={containerRef}>
            <button
                onClick={() => seasons.length > 1 && setIsOpen(!isOpen)}
                className={cn(
                    "flex items-center gap-1.5 bg-zinc-800/80 backdrop-blur-md text-white text-xs font-semibold px-3 py-1.5 rounded-lg border border-white/10 transition-all shadow-sm whitespace-nowrap active:scale-95",
                    seasons.length > 1 ? "hover:bg-zinc-700/80 cursor-pointer" : "cursor-default"
                )}
            >
                <span className="truncate max-w-[110px]">{selectedSeason?.name || 'Chọn Server'}</span>
                {seasons.length > 1 && (
                    <ChevronDown className={cn("w-3.5 h-3.5 text-gray-400 transition-transform duration-200 shrink-0", isOpen && "rotate-180")} />
                )}
            </button>

            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        initial={{ opacity: 0, y: -10, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -10, scale: 0.95 }}
                        transition={{ duration: 0.15, ease: "easeOut" }}
                        className="absolute right-0 top-full mt-2 w-52 bg-[#1a1a1a] border border-zinc-700/50 rounded-xl shadow-2xl shadow-black/50 overflow-hidden z-50 p-1.5"
                    >
                        <div className="max-h-64 overflow-y-auto scrollbar-thin scrollbar-thumb-zinc-700 scrollbar-track-transparent">
                            {seasons.map((season) => (
                                <button
                                    key={season.id}
                                    onClick={() => {
                                        onSelect(season.id);
                                        setIsOpen(false);
                                    }}
                                    className={cn(
                                        "w-full flex items-center justify-between px-3 py-2.5 text-xs rounded-lg transition-all text-left mb-1 last:mb-0",
                                        selectedSeasonId === season.id
                                            ? "bg-zinc-800 text-white font-semibold shadow-sm"
                                            : "text-gray-400 hover:text-white hover:bg-zinc-800/50"
                                    )}
                                >
                                    <span className="truncate">{season.name}</span>
                                    {selectedSeasonId === season.id && (
                                        <Check className="w-3.5 h-3.5 text-red-500 shrink-0 ml-2" />
                                    )}
                                </button>
                            ))}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
