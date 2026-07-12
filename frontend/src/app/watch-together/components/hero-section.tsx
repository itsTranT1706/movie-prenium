'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { ChevronDown } from 'lucide-react';

export const HeroSection: React.FC<{ children?: React.ReactNode }> = ({ children }) => {
    const scrollToRoomList = () => {
        document.getElementById('room-list')?.scrollIntoView({ behavior: 'smooth' });
    };

    return (
        <div className="relative w-full min-h-[90vh] flex flex-col items-center justify-center pt-24 md:pt-32 pb-12 overflow-hidden">
            {/* Background Image */}
            <div className="absolute inset-0 z-0">
                <img
                    src="https://i.pinimg.com/736x/11/26/f3/1126f37253478801ad7638e8e8dbb6ff.jpg"
                    alt="Theater Background"
                    className="w-full h-full object-cover brightness-[0.3]"
                />
                <div className="absolute inset-0 bg-gradient-to-b from-black/80 via-black/40 to-black z-10" />

                {/* Cinematic Top Spotlight */}
                <div className="absolute top-0 left-0 w-full h-full z-10 pointer-events-none mix-blend-screen overflow-hidden">
                    <div className="absolute -top-[20%] left-[10%] w-[60%] h-[100%] bg-[radial-gradient(ellipse_50%_100%_at_top,rgba(6,182,212,0.15)_0%,transparent_70%)] animate-[pulse_8s_ease-in-out_infinite]" />
                    <div className="absolute -top-[10%] left-[50%] -translate-x-1/2 w-[70%] h-[100%] bg-[radial-gradient(ellipse_50%_100%_at_top,rgba(168,85,247,0.1)_0%,transparent_70%)] animate-[pulse_6s_ease-in-out_infinite_1s]" />
                    <div className="absolute -top-[20%] right-[10%] w-[60%] h-[100%] bg-[radial-gradient(ellipse_50%_100%_at_top,rgba(229,9,20,0.15)_0%,transparent_70%)] animate-[pulse_10s_ease-in-out_infinite_2s]" />
                </div>

                <div
                    className="absolute inset-y-0 right-0 w-full pointer-events-none mix-blend-overlay z-0 opacity-100"
                    style={{
                        backgroundImage: `radial-gradient(circle, rgba(0, 0, 0, 0.4) 1px, transparent 1px), radial-gradient(circle, rgba(255, 255, 255, 0.15) 1px, transparent 1px)`,
                        backgroundSize: '4px 4px, 4px 4px',
                        backgroundPosition: '0 0, 2px 2px',
                        opacity: 0.2,
                        maskImage: `radial-gradient(circle at 50% 50%, transparent 0%, black 100%)`,
                    }}
                />
            </div>

            {children}

            {/* Scroll Down Indicator */}
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 1, duration: 1 }}
                className="mt-auto mb-4 flex flex-col items-center cursor-pointer z-20 group relative"
                onClick={scrollToRoomList}
            >
                <span className="text-[10px] uppercase tracking-widest text-white/30 group-hover:text-[#e50914] transition-colors mb-2">Xem danh sách phòng</span>
                <ChevronDown className="w-5 h-5 text-white/30 group-hover:text-[#e50914] animate-bounce" />
            </motion.div>

            {/* Bottom Fade */}
            <div className="absolute bottom-0 w-full h-[150px] bg-gradient-to-t from-black via-black/80 to-transparent pointer-events-none z-10" />

            {/* Cinematic Curved Divider */}
            <div className="absolute -bottom-[1px] left-0 right-0 h-[60px] md:h-[100px] pointer-events-none z-30 overflow-visible">
                <svg
                    viewBox="0 0 1440 100"
                    className="w-full h-full block overflow-visible"
                    preserveAspectRatio="none"
                >
                    <path
                        d="M0,100 L0,0 Q720,-40 1440,0 L1440,100 Z"
                        fill="#000000"
                        stroke="none"
                    />
                    <path
                        d="M0,0 Q720,-44 1440,0 L1440,1 Q720,-36 0,1 Z"
                        fill="#e50914"
                        stroke="none"
                    />
                </svg>
            </div>
        </div>
    );
};
