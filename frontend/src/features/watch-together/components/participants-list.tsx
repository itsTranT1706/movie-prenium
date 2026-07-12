'use client';

import React from 'react';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import { cn } from '@/shared/lib/utils';
import type { Participant } from '../hooks/types';

interface ParticipantsListProps {
    participants: Participant[];
    localUserId: string | undefined;
}

export const ParticipantsList: React.FC<ParticipantsListProps> = ({ participants, localUserId }) => {
    return (
        <div className="h-full overflow-y-auto p-3 scrollbar-thin scrollbar-thumb-[#1a1b1e]">
            <div className="mb-2 uppercase text-xs font-bold text-zinc-500 px-2 tracking-wider">
                Đang trực tuyến — {participants.length}
            </div>
            <div className="space-y-0.5">
                {participants.map(p => (
                    <div key={p.id} className="flex items-center gap-3 p-2 rounded-lg hover:bg-white/5 cursor-pointer group transition-all">
                        <div className="relative">
                            <Avatar className="h-8 w-8 border border-white/5 shadow-lg">
                                <AvatarImage src={p.user?.avatar} />
                                <AvatarFallback className="bg-zinc-800 text-white text-xs font-bold">
                                    {p.user?.name?.[0]}
                                </AvatarFallback>
                            </Avatar>
                            <div className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-green-500 rounded-full border-2 border-[#1a1b1e]" />
                        </div>
                        <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between">
                                <p className={cn(
                                    "text-[14px] font-medium truncate transition-colors",
                                    p.role === 'OWNER' ? 'text-amber-500' : 'text-zinc-400 group-hover:text-white'
                                )}>
                                    {p.user?.name}
                                    {p.userId === localUserId && <span className="text-zinc-600 ml-1 text-xs font-normal lowercase">(Bạn)</span>}
                                </p>
                            </div>
                            {p.role !== 'VIEWER' && (
                                <span className="text-[9px] font-bold uppercase tracking-widest px-1.5 py-px rounded-sm bg-white/5 text-zinc-500 border border-white/5 inline-block mt-0.5">
                                    {p.role}
                                </span>
                            )}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};