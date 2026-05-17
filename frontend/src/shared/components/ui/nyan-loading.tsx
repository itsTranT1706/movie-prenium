'use client';

import React from 'react';

interface NyanLoadingProps {
  className?: string;
}

/**
 * The "Soul" of the project - Original Spinner + Nyan Cat
 */
export function NyanLoading({ className = '' }: NyanLoadingProps) {
  const [isDelayedVisible, setIsDelayedVisible] = React.useState(false);

  React.useEffect(() => {
    const timer = setTimeout(() => {
      setIsDelayedVisible(true);
    }, 300); // Only show after 300ms to avoid flickering on fast transitions
    return () => clearTimeout(timer);
  }, []);

  if (!isDelayedVisible) return null;

  return (
    <div className={`flex flex-col items-center justify-center ${className}`}>
      <div className="relative flex items-center justify-center">
        <div className="w-16 h-16 border-4 border-[#e50914] border-t-transparent rounded-full animate-spin shadow-[0_0_15px_rgba(229,9,20,0.2)]" />
      </div>
      
      {/* The Soul: Nyan Cat */}
      <div className="fixed bottom-0 right-0 w-full pointer-events-none flex justify-center z-[100]">
        <img
          src="https://gist.githubusercontent.com/brudnak/aba00c9a1c92d226f68e8ad8ba1e0a40/raw/nyan-cat.gif"
          alt="Loading..."
          className="h-24 w-auto object-contain mb-2 mr-4 drop-shadow-[0_0_15px_rgba(255,255,255,0.2)]"
        />
      </div>
    </div>
  );
}
