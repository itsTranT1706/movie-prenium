import React from 'react';
import { AlertTriangle } from 'lucide-react';
import Hls from 'hls.js';

interface PlayerErrorStateProps {
  hasError: boolean;
  errorMessage: string;
  onSwitchToEmbed?: () => void;
  setHasError: (val: boolean) => void;
  videoRef: React.RefObject<HTMLVideoElement | null>;
  hlsRef: React.MutableRefObject<Hls | null>;
  m3u8Url: string;
  /** Starts a self-hosted video over; it has no embedded player to fall back to. */
  onRetry?: () => void;
}

export function PlayerErrorState({
  hasError,
  errorMessage,
  onSwitchToEmbed,
  setHasError,
  videoRef,
  hlsRef,
  m3u8Url,
  onRetry
}: PlayerErrorStateProps) {
  if (!hasError) return null;

  return (
    <div className="absolute inset-0 bg-zinc-950 flex flex-col items-center justify-center p-6 text-center z-50">
      <AlertTriangle className="w-12 h-12 text-red-500 mb-4 animate-bounce" />
      <h3 className="text-lg font-black tracking-wide mb-2 uppercase text-white">{errorMessage}</h3>
      <p className="text-zinc-500 text-xs max-w-md mb-6 leading-relaxed">
        {onRetry
          ? 'Bạn có thể thử lại, hoặc chọn máy chủ khác nếu phim có.'
          : 'Luồng phát video gặp sự cố. Bạn có thể thử chuyển qua sử dụng trình phát nhúng truyền thống (Iframe).'}
      </p>
      <div className="flex gap-4">
        {onSwitchToEmbed && !onRetry && (
          <button
            onClick={onSwitchToEmbed}
            className="px-5 py-2.5 bg-red-600 hover:bg-red-700 active:scale-95 text-white text-xs font-black uppercase tracking-wider rounded-full shadow-lg shadow-red-600/20 transition-all cursor-pointer"
          >
            Chuyển sang nguồn Nhúng (Iframe)
          </button>
        )}
        <button
          onClick={() => {
            setHasError(false);
            if (onRetry) return onRetry();
            if (videoRef.current) {
              if (Hls.isSupported() && hlsRef.current) {
                hlsRef.current.loadSource(m3u8Url);
              } else {
                videoRef.current.src = m3u8Url;
              }
              videoRef.current.load();
            }
          }}
          className="px-5 py-2.5 bg-zinc-800 hover:bg-zinc-700 active:scale-95 text-white text-xs font-black uppercase tracking-wider rounded-full transition-all cursor-pointer border border-white/10"
        >
          Thử lại
        </button>
      </div>
    </div>
  );
}
