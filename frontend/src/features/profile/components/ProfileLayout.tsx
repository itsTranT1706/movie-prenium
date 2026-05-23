'use client';

import React from 'react';
import { User } from '@/types';

/**
 * ProfileLayout Component - Corrected Reference Design
 */

export interface ProfileLayoutProps {
  user: User;
  children: React.ReactNode;
  sidebar: React.ReactNode;
  tabs: React.ReactNode;
}

export const ProfileLayout: React.FC<ProfileLayoutProps> = ({
  user,
  children,
  sidebar,
  tabs,
}) => {
  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white relative">
      {/* Top Half Blurred Backdrop */}
      <div className="absolute top-0 left-0 w-full h-[60vh] z-0 overflow-hidden pointer-events-none">
         {/* 1. Image Layer */}
         {user.backdrop ? (
            <div
              key={user.backdrop}
              className="absolute inset-0 bg-cover bg-top blur-[2px] scale-105 opacity-40 transition-all duration-1000"
              style={{ backgroundImage: `url(${user.backdrop})` }}
            />
         ) : (
            <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1485846234645-a62644f84728?q=80&w=2059&auto=format&fit=crop')] bg-cover bg-top blur-[2px] scale-105 opacity-40" />
         )}
         
         {/* 2. Uniform Dimming Overlay */}
         <div className="absolute inset-0 bg-[#0a0a0a]/20" />

         {/* 3. Seamless Fade Gradient (Bottom edge matches page bg exactly) */}
         <div className="absolute inset-0 bg-gradient-to-b from-transparent via-[#0a0a0a]/60 to-[#0a0a0a] to-100%" />
      </div>

      <div className="relative z-10 pt-32 pb-20">
        <div className="container mx-auto max-w-7xl px-4 md:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
            
            {/* Left Column: Basic Identity Card (No Nav) */}
            <div className="lg:col-span-4 xl:col-span-4 relative z-[100]">
              <div className="lg:sticky lg:top-28">
                {sidebar}
              </div>
            </div>

            {/* Right Column: Tabs (Top) + Content (Bottom) */}
            <div className="lg:col-span-8 xl:col-span-8 flex flex-col gap-8">
              {/* Tabs Section - Fully transparent and seamless */}
              <div className="lg:sticky lg:top-24 z-30 pt-2">
                 {tabs}
              </div>

              {/* Main Content Area */}
              <main className="animate-in fade-in slide-in-from-bottom-4 duration-700">
                {children}
              </main>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
};
