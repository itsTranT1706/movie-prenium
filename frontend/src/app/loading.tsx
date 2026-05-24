'use client';

import { NyanLoading } from '@/shared/components/ui/nyan-loading';

/**
 * Standard Loading UI - The "Soul" of the project
 * Featuring the Nyan Cat and the red spinner
 */
export default function Loading() {
  return (
    <div className="fixed inset-0 z-[99999] bg-black/20 backdrop-blur-xl flex items-center justify-center">
      <NyanLoading />
    </div>
  );
}
