'use client';

import { NavigationLink } from '@/shared/components/ui';
import { getWatchUrlId } from '@/shared/lib/utils/movie-url';

interface TopWeeklyMoviesSidebarProps {
    movies: any[];
    title?: string;
}

export function TopWeeklyMoviesSidebar({ movies, title = 'Top phim tuần này' }: TopWeeklyMoviesSidebarProps) {
    if (!movies || movies.length === 0) return null;

    return (
        <div>
            <h2 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
                <svg className="w-6 h-6 text-white shrink-0" viewBox="0 0 24 25" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <g clipPath="url(#clip0_137_1522)">
                        <path fillRule="evenodd" clipRule="evenodd" d="M1.88 16.99C1.85 14.59 3.03 11.89 5.01 10.01C6.37 8.71 9.25 6.77 13.44 7.84L12.92 8.88C12.81 9.1 12.59 9.25 12.34 9.29L8.75 9.81C8.44 9.84 8.15 9.99 7.93 10.22C7.68 10.49 7.54 10.84 7.55 11.21C7.56 11.58 7.71 11.92 7.97 12.16L10.58 14.67C10.75 14.84 10.84 15.08 10.79 15.33L10.75 15.58C8 14.18 4.54 15.29 1.88 16.99ZM23.57 12.17C23.8 11.96 23.95 11.67 23.99 11.35C24.04 10.99 23.94 10.62 23.72 10.34C23.49 10.05 23.17 9.86 22.8 9.81L19.21 9.29C18.96 9.25 18.74 9.1 18.63 8.88L17.02 5.66L17.02 5.66C16.89 5.4 16.68 5.19 16.42 5.06C16.09 4.89 15.71 4.86 15.35 4.97C14.99 5.08 14.7 5.33 14.53 5.66L14.3 6.12C10.44 5.01 6.59 5.92 3.72 8.65C0.81 11.41 -0.59 15.53 0.23 18.89C0.31 19.2 0.54 19.45 0.84 19.55C0.94 19.59 1.04 19.6 1.15 19.6C1.35 19.6 1.56 19.53 1.73 19.4C3.69 17.85 7.7 15.71 10.32 17.5C10.35 17.52 10.38 17.52 10.41 17.54L10.18 18.86C10.13 19.15 10.18 19.46 10.32 19.74C10.68 20.41 11.52 20.67 12.2 20.32L15.41 18.65C15.64 18.54 15.91 18.54 16.13 18.65L19.36 20.32C19.57 20.43 19.79 20.48 20.01 20.48C20.08 20.48 20.15 20.47 20.22 20.46C20.98 20.33 21.49 19.62 21.37 18.86L20.76 15.33C20.71 15.08 20.8 14.84 20.98 14.67L23.57 12.17Z" fill="currentColor"></path>
                    </g>
                    <defs>
                        <clipPath id="clip0_137_1522">
                            <rect width="24" height="24" fill="white" transform="translate(0 0.5)"></rect>
                        </clipPath>
                    </defs>
                </svg>
                {title}
            </h2>
            <div className="flex flex-col gap-4">
                {movies.map((item: any, index: number) => (
                    <NavigationLink
                        key={item.id}
                        href={`/movies/${getWatchUrlId(item)}`}
                        className="group flex items-center relative pl-10 pr-3 py-2.5 hover:bg-white/5 rounded-xl transition-all duration-300"
                    >
                        {/* Big Outlined Rank Number */}
                        <div className="absolute -left-3 w-28 h-full flex items-center justify-center pointer-events-none select-none z-0">
                            <svg
                                width="100%"
                                height="100%"
                                viewBox="0 0 100 100"
                                className="overflow-visible"
                                preserveAspectRatio="xMidYMid meet"
                            >
                                <text
                                    x="50%"
                                    y="60%"
                                    dominantBaseline="middle"
                                    textAnchor="middle"
                                    fontSize="135"
                                    fill="none"
                                    stroke="#555"
                                    strokeWidth="3.5"
                                    className="font-black tracking-tighter opacity-100 group-hover:stroke-[#E50914] transition-colors duration-300"
                                    style={{ fontFamily: 'Inter, sans-serif' }}
                                >
                                    {index + 1}
                                </text>
                            </svg>
                        </div>

                        {/* Poster */}
                        <div className="relative z-10 w-[88px] h-[125px] flex-shrink-0 rounded-md shadow-lg ml-6 group-hover:scale-105 transition-transform duration-300 overflow-hidden">
                            <img
                                src={item.posterUrl}
                                alt={item.title}
                                className="w-full h-full object-cover rounded-md"
                                loading="lazy"
                            />
                        </div>

                        {/* Info */}
                        <div className="flex-1 min-w-0 pl-4 z-10 relative">
                            <h3 className="text-white text-base font-bold mb-1 line-clamp-2 group-hover:text-[#E50914] transition-colors leading-snug">
                                {item.title}
                            </h3>
                            {item.originalTitle && item.originalTitle !== item.title && (
                                <p className="text-xs text-zinc-400 font-normal line-clamp-1 mb-1.5">
                                    {item.originalTitle}
                                </p>
                            )}
                            <div className="flex items-center gap-2 text-[11px] text-zinc-400 font-medium">
                                <span className="px-1.5 py-0.5 bg-gradient-to-r from-slate-100 via-yellow-100 to-zinc-300 border border-white rounded text-zinc-900 font-black shadow-sm">{item.quality || 'HD'}</span>
                                <span>•</span>
                                <span>{item.year || new Date().getFullYear()}</span>
                            </div>
                        </div>
                    </NavigationLink>
                ))}
            </div>
        </div>
    );
}
