import React, { forwardRef, useId } from 'react';

export interface PhePhimIconProps extends React.ComponentPropsWithoutRef<'svg'> {
  size?: number | string;
}

// Play Icon: Sleek, bold rounded triangle with hover scale-up bounce
export const PlayIcon = forwardRef<SVGSVGElement, PhePhimIconProps>(
  ({ size = 24, className = '', strokeWidth = 2, ...props }, ref) => {
    const parsedStroke = typeof strokeWidth === 'number' ? strokeWidth : parseFloat(String(strokeWidth)) || 2;
    return (
      <svg
        ref={ref}
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        width={size}
        height={size}
        fill="none"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        className={`phephim-icon ${className}`}
        {...props}
      >
        <style>{`
          .play-circle { transition: transform 0.25s cubic-bezier(0.34, 1.56, 0.64, 1); transform-origin: 12px 12px; }
          .play-tri { transition: transform 0.25s cubic-bezier(0.34, 1.56, 0.64, 1); transform-origin: 12px 12px; }
          svg:hover .play-circle { transform: scale(1.05); }
          svg:hover .play-tri { transform: scale(1.15); }
        `}</style>
        {/* Outer Circle (Outline, slightly thicker) */}
        <circle className="play-circle" cx="12" cy="12" r="10" strokeWidth={parsedStroke + 0.5} />
        {/* Inner Triangle (Filled) */}
        <polygon className="play-tri" points="10,8 16.5,12 10,16" fill="currentColor" stroke="none" />
      </svg>
    );
  }
);
PlayIcon.displayName = 'PlayIcon';

// Pause Icon: Circular outline pause button containing two parallel vertical bars
export const PauseIcon = forwardRef<SVGSVGElement, PhePhimIconProps>(
  ({ size = 24, className = '', strokeWidth = 2, ...props }, ref) => {
    const parsedStroke = typeof strokeWidth === 'number' ? strokeWidth : parseFloat(String(strokeWidth)) || 2;
    return (
      <svg
        ref={ref}
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        width={size}
        height={size}
        fill="none"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        className={`phephim-icon ${className}`}
        {...props}
      >
        <style>{`
          .pause-circle { transition: transform 0.25s cubic-bezier(0.34, 1.56, 0.64, 1); transform-origin: 12px 12px; }
          .pause-bar { transition: transform 0.25s cubic-bezier(0.34, 1.56, 0.64, 1); transform-origin: 12px 12px; }
          svg:hover .pause-circle { transform: scale(1.05); }
          svg:hover .pause-bar { transform: scale(1.1); }
        `}</style>
        {/* Outer Circle (Outline, slightly thicker) */}
        <circle className="pause-circle" cx="12" cy="12" r="10" strokeWidth={parsedStroke + 0.5} />
        {/* Inner Pause Bars (Filled) */}
        <g className="pause-bar">
          <rect x="9" y="8" width="2.2" height="8" rx="1" fill="currentColor" stroke="none" />
          <rect x="12.8" y="8" width="2.2" height="8" rx="1" fill="currentColor" stroke="none" />
        </g>
      </svg>
    );
  }
);
PauseIcon.displayName = 'PauseIcon';

// Seek Backward 10s Icon: Circular arc arrow counter-clockwise with "10" inside (Netflix/Prime style)
// Animation: The circular arrow loop rotates counter-clockwise on hover, while the "10" stays upright.
export const SeekBackward10Icon = forwardRef<SVGSVGElement, PhePhimIconProps>(
  ({ size = 24, className = '', strokeWidth = 2, ...props }, ref) => {
    return (
      <svg
        ref={ref}
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        width={size}
        height={size}
        fill="none"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        className={`phephim-icon ${className}`}
        {...props}
      >
        <style>{`
          .seek-bw-group { transition: transform 0.4s cubic-bezier(0.34, 1.56, 0.64, 1); transform-origin: 12px 12px; }
          svg:hover .seek-bw-group { transform: rotate(-35deg); }
        `}</style>
        <g className="seek-bw-group">
          {/* Curved arrow rotating counter-clockwise (exact Lucide RotateCcw path) */}
          <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
          <path d="M3 3v5h5" />
        </g>
        {/* Number 10 drawn as paths for crisp vector rendering on all devices, perfectly centered and synchronized */}
        <path d="M8.75 9.5v5.5" fill="none" strokeWidth={strokeWidth} />
        <path d="M12.25 11a1.5 1.5 0 0 1 3 0v2.5a1.5 1.5 0 0 1-3 0Z" fill="none" strokeWidth={strokeWidth} />
      </svg>
    );
  }
);
SeekBackward10Icon.displayName = 'SeekBackward10Icon';

// Seek Forward 10s Icon: Circular arc arrow clockwise with "10" inside (Netflix/Prime style)
// Animation: The circular arrow loop rotates clockwise on hover, while the "10" stays upright.
export const SeekForward10Icon = forwardRef<SVGSVGElement, PhePhimIconProps>(
  ({ size = 24, className = '', strokeWidth = 2, ...props }, ref) => {
    return (
      <svg
        ref={ref}
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        width={size}
        height={size}
        fill="none"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        className={`phephim-icon ${className}`}
        {...props}
      >
        <style>{`
          .seek-fw-group { transition: transform 0.4s cubic-bezier(0.34, 1.56, 0.64, 1); transform-origin: 12px 12px; }
          svg:hover .seek-fw-group { transform: rotate(35deg); }
        `}</style>
        <g className="seek-fw-group">
          {/* Curved arrow rotating clockwise (exact Lucide RotateCw path) */}
          <path d="M21 12a9 9 0 1 1-9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" />
          <path d="M21 3v5h-5" />
        </g>
        {/* Number 10 drawn as paths for crisp vector rendering on all devices, perfectly centered and synchronized */}
        <path d="M8.75 9.5v5.5" fill="none" strokeWidth={strokeWidth} />
        <path d="M12.25 11a1.5 1.5 0 0 1 3 0v2.5a1.5 1.5 0 0 1-3 0Z" fill="none" strokeWidth={strokeWidth} />
      </svg>
    );
  }
);
SeekForward10Icon.displayName = 'SeekForward10Icon';

// Volume Up Icon: Speaker + 3 waves (filled style speaker)
// Animation: Soundwaves ripple outwards sequentially on hover.
export const VolumeUpIcon = forwardRef<SVGSVGElement, PhePhimIconProps>(
  ({ size = 24, className = '', strokeWidth = 2, ...props }, ref) => {
    return (
      <svg
        ref={ref}
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        width={size}
        height={size}
        fill="none"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        className={`phephim-icon ${className}`}
        {...props}
      >
        <style>{`
          @keyframes ripple {
            0%, 100% { opacity: 0.3; }
            50% { opacity: 1; }
          }
          .vol-wave-1, .vol-wave-2, .vol-wave-3 { transition: opacity 0.3s; }
          svg:hover .vol-wave-1 { animation: ripple 1.2s infinite 0s; }
          svg:hover .vol-wave-2 { animation: ripple 1.2s infinite 0.3s; }
          svg:hover .vol-wave-3 { animation: ripple 1.2s infinite 0.6s; }
        `}</style>
        {/* Filled speaker body */}
        <path d="M11 5a1 1 0 0 0-1.7-.7L5.5 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.5l3.8 3.7a1 1 0 0 0 1.7-.7V5Z" fill="currentColor" />
        {/* Soundwaves */}
        <path className="vol-wave-1" d="M15.5 8.5a4.95 4.95 0 0 1 0 7" />
        <path className="vol-wave-2" d="M18.5 6a9 9 0 0 1 0 12" />
        <path className="vol-wave-3" d="M21.5 3.5a13 13 0 0 1 0 17" />
      </svg>
    );
  }
);
VolumeUpIcon.displayName = 'VolumeUpIcon';

// Volume Mute Icon: Speaker + 'X' (filled style speaker)
// Animation: The 'X' scales up and spins 90 degrees on hover.
export const VolumeMuteIcon = forwardRef<SVGSVGElement, PhePhimIconProps>(
  ({ size = 24, className = '', strokeWidth = 2, ...props }, ref) => {
    return (
      <svg
        ref={ref}
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        width={size}
        height={size}
        fill="none"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        className={`phephim-icon ${className}`}
        {...props}
      >
        <style>{`
          .mute-x { transition: transform 0.3s ease; transform-origin: 19px 12.5px; }
          svg:hover .mute-x { transform: scale(1.15) rotate(90deg); }
        `}</style>
        <path d="M11 5a1 1 0 0 0-1.7-.7L5.5 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.5l3.8 3.7a1 1 0 0 0 1.7-.7V5Z" fill="currentColor" />
        {/* X Mark */}
        <path className="mute-x" d="M16 9.5l6 6M22 9.5l-6 6" />
      </svg>
    );
  }
);
VolumeMuteIcon.displayName = 'VolumeMuteIcon';

// Fullscreen Icon: 4 elegant corners with rounded bends
// Animation: Corner brackets expand outwards on hover.
export const FullscreenIcon = forwardRef<SVGSVGElement, PhePhimIconProps>(
  ({ size = 24, className = '', strokeWidth = 2, ...props }, ref) => {
    return (
      <svg
        ref={ref}
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        width={size}
        height={size}
        fill="none"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        className={`phephim-icon ${className}`}
        {...props}
      >
        <style>{`
          .fs-c1, .fs-c2, .fs-c3, .fs-c4 { transition: transform 0.25s ease; }
          svg:hover .fs-c1 { transform: translate(-1.5px, -1.5px); }
          svg:hover .fs-c2 { transform: translate(1.5px, -1.5px); }
          svg:hover .fs-c3 { transform: translate(-1.5px, 1.5px); }
          svg:hover .fs-c4 { transform: translate(1.5px, 1.5px); }
        `}</style>
        {/* Rounded L-shapes matching user mockup */}
        <path className="fs-c1" d="M9 4H6a2 2 0 0 0-2 2v3" />
        <path className="fs-c2" d="M15 4h3a2 2 0 0 1 2 2v3" />
        <path className="fs-c3" d="M4 15v3a2 2 0 0 0 2 2h3" />
        <path className="fs-c4" d="M20 15v3a2 2 0 0 1-2 2h-3" />
      </svg>
    );
  }
);
FullscreenIcon.displayName = 'FullscreenIcon';

// Exit Fullscreen Icon: 4 corners pointing inward
// Animation: Corner brackets slide inwards on hover.
export const ExitFullscreenIcon = forwardRef<SVGSVGElement, PhePhimIconProps>(
  ({ size = 24, className = '', strokeWidth = 2, ...props }, ref) => {
    return (
      <svg
        ref={ref}
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        width={size}
        height={size}
        fill="none"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        className={`phephim-icon ${className}`}
        {...props}
      >
        <style>{`
          .efs-c1, .efs-c2, .efs-c3, .efs-c4 { transition: transform 0.25s ease; }
          svg:hover .efs-c1 { transform: translate(1.5px, 1.5px); }
          svg:hover .efs-c2 { transform: translate(-1.5px, 1.5px); }
          svg:hover .efs-c3 { transform: translate(1.5px, -1.5px); }
          svg:hover .efs-c4 { transform: translate(-1.5px, -1.5px); }
        `}</style>
        <path className="efs-c1" d="M4 9h3a2 2 0 0 0 2-2V4" />
        <path className="efs-c2" d="M20 9h-3a2 2 0 0 1-2-2V4" />
        <path className="efs-c3" d="M4 15h3a2 2 0 0 1 2 2v3" />
        <path className="efs-c4" d="M20 15h-3a2 2 0 0 0-2 2v3" />
      </svg>
    );
  }
);
ExitFullscreenIcon.displayName = 'ExitFullscreenIcon';

// Watch Together Icon: Apple Podcast / Antenna style (solid head, rounded stem, concentric waves)
// Animation: Concentric waves ripple sequentially on hover.
export const WatchTogetherIcon = forwardRef<SVGSVGElement, PhePhimIconProps>(
  ({ size = 24, className = '', strokeWidth = 2, ...props }, ref) => {
    return (
      <svg
        ref={ref}
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        width={size}
        height={size}
        fill="none"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        className={`phephim-icon ${className}`}
        {...props}
      >
        <style>{`
          @keyframes ripple {
            0%, 100% { opacity: 0.3; }
            50% { opacity: 1; }
          }
          .ap-w1, .ap-w2 { transition: opacity 0.3s; }
          svg:hover .ap-w1 { animation: ripple 1.2s infinite 0s; }
          svg:hover .ap-w2 { animation: ripple 1.2s infinite 0.4s; }
        `}</style>
        {/* Central silhouette (solid head + outline stem) */}
        <circle cx="12" cy="10.5" r="1.5" fill="currentColor" stroke="none" />
        <line x1="12" y1="13.5" x2="12" y2="19.5" />
        
        {/* Concentric waves */}
        <path className="ap-w1" d="M 15.5 14 A 5 5 0 1 0 8.5 14" />
        <path className="ap-w2" d="M 18 16.5 A 8.5 8.5 0 1 0 6 16.5" />
      </svg>
    );
  }
);
WatchTogetherIcon.displayName = 'WatchTogetherIcon';

// Settings Icon: Stylized high-tech nested hexagon cog (hexagon nested inside hexagon)
// Animation: Outer hexagon spins slowly on hover like a mechanical gyro, while the inner hexagon remains static.
export const SettingsIcon = forwardRef<SVGSVGElement, PhePhimIconProps>(
  ({ size = 24, className = '', strokeWidth = 2, ...props }, ref) => {
    return (
      <svg
        ref={ref}
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        width={size}
        height={size}
        fill="none"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        className={`phephim-icon ${className}`}
        {...props}
      >
        <style>{`
          @keyframes rotate-outer {
            100% { transform: rotate(360deg); }
          }
          .gear-outer { transform-origin: 12px 12px; transition: transform 0.3s; }
          svg:hover .gear-outer { animation: rotate-outer 8s linear infinite; }
        `}</style>
        {/* Outer Hexagon */}
        <polygon className="gear-outer" points="12,3 20,7.5 20,16.5 12,21 4,16.5 4,7.5" />
        {/* Inner Hexagon (Shrunk to 1/3 scale of outer hexagon for better proportions) */}
        <polygon points="12,9 14.6,10.5 14.6,13.5 12,15 9.4,13.5 9.4,10.5" />
      </svg>
    );
  }
);
SettingsIcon.displayName = 'SettingsIcon';

// PiP Icon: Main background outline screen overlapping a solid foreground screen
// Animation: Small foreground screen slides slightly up-left on hover.
export const PipIcon = forwardRef<SVGSVGElement, PhePhimIconProps>(
  ({ size = 24, className = '', strokeWidth = 2, ...props }, ref) => {
    return (
      <svg
        ref={ref}
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        width={size}
        height={size}
        fill="none"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        className={`phephim-icon ${className}`}
        {...props}
      >
        <style>{`
          .pip-screen { transition: transform 0.25s cubic-bezier(0.34, 1.56, 0.64, 1); transform-origin: 16px 14.5px; }
          svg:hover .pip-screen { transform: translate(-1.5px, -1.5px); }
        `}</style>
        {/* Main Background Screen (Outline) */}
        <rect x="3" y="5" width="14" height="10" rx="1.5" />
        {/* Small Foreground PiP Window (Solid, overlapping bottom right) */}
        <rect className="pip-screen" x="11" y="11" width="10" height="7" rx="1" fill="currentColor" stroke="none" />
      </svg>
    );
  }
);
PipIcon.displayName = 'PipIcon';



// Prev Episode Icon (Skip Back): Outline vertical bar + outline left-pointing triangle
// Animation: The triangle slides left to tap the bar on hover.
export const PrevEpisodeIcon = forwardRef<SVGSVGElement, PhePhimIconProps>(
  ({ size = 24, className = '', strokeWidth = 2, ...props }, ref) => {
    return (
      <svg
        ref={ref}
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        width={size}
        height={size}
        fill="none"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        className={`phephim-icon ${className}`}
        {...props}
      >
        <style>{`
          .prev-tri { transition: transform 0.25s cubic-bezier(0.34, 1.56, 0.64, 1); }
          svg:hover .prev-tri { transform: translateX(-1.5px); }
        `}</style>
        <line x1="7" y1="5" x2="7" y2="19" />
        <polygon className="prev-tri" points="17,5 17,19 9,12" />
      </svg>
    );
  }
);
PrevEpisodeIcon.displayName = 'PrevEpisodeIcon';

// Next Episode Icon (Skip Forward): Outline left-pointing triangle + outline vertical bar
// Animation: The triangle slides right to tap the bar on hover.
export const NextEpisodeIcon = forwardRef<SVGSVGElement, PhePhimIconProps>(
  ({ size = 24, className = '', strokeWidth = 2, ...props }, ref) => {
    return (
      <svg
        ref={ref}
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        width={size}
        height={size}
        fill="none"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        className={`phephim-icon ${className}`}
        {...props}
      >
        <style>{`
          .next-tri { transition: transform 0.25s cubic-bezier(0.34, 1.56, 0.64, 1); }
          svg:hover .next-tri { transform: translateX(1.5px); }
        `}</style>
        <polygon className="next-tri" points="7,5 7,19 15,12" />
        <line x1="17" y1="5" x2="17" y2="19" />
      </svg>
    );
  }
);
NextEpisodeIcon.displayName = 'NextEpisodeIcon';

// Episode List Icon: Stacked horizontal bars/cards representing seasons/episodes list
// Animation: The background bars lift upwards sequentially on hover, while the play outline scales.
export const EpisodeListIcon = forwardRef<SVGSVGElement, PhePhimIconProps>(
  ({ size = 24, className = '', strokeWidth = 2, ...props }, ref) => {
    return (
      <svg
        ref={ref}
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        width={size}
        height={size}
        fill="none"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        className={`phephim-icon ${className}`}
        {...props}
      >
        <style>{`
          .bar-top, .bar-mid, .play-outline { transition: transform 0.25s cubic-bezier(0.34, 1.56, 0.64, 1); }
          svg:hover .bar-top { transform: translateY(-1.5px); }
          svg:hover .bar-mid { transform: translateY(-0.75px); }
          svg:hover .play-outline { transform: scale(1.15); transform-origin: 12px 14.5px; }
        `}</style>
        {/* Top bar (shortest) */}
        <path className="bar-top" d="M 9 3 H 15" />
        {/* Middle bar (medium) */}
        <path className="bar-mid" d="M 6.5 6 H 17.5" />
        {/* Main Card (longest) */}
        <rect x="4" y="9" width="16" height="11" rx="2" />
        {/* Play outline inside */}
        <polygon className="play-outline" points="10.5,12 14.5,14.5 10.5,17" />
      </svg>
    );
  }
);
EpisodeListIcon.displayName = 'EpisodeListIcon';

// Search Filter Icon: Modern 2x2 grid where the top-right cell is a magnifying glass
// Animation: Exploding grid transition on hover with search glass scale-up.
export const SearchFilterIcon = forwardRef<SVGSVGElement, PhePhimIconProps>(
  ({ size = 24, className = '', strokeWidth = 2, ...props }, ref) => {
    return (
      <svg
        ref={ref}
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        width={size}
        height={size}
        fill="none"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        className={`phephim-icon ${className}`}
        {...props}
      >
        <style>{`
          .filter-tl, .filter-tr, .filter-bl, .filter-br { transition: transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1), opacity 0.3s ease; }
          .filter-tl { transform-origin: 7px 7px; }
          .filter-tr { transform-origin: 17px 7px; }
          .filter-bl { transform-origin: 7px 17px; }
          .filter-br { transform-origin: 17px 17px; }
          svg:hover .filter-tl { transform: translate(-1.5px, -1.5px); opacity: 0.6; }
          svg:hover .filter-tr { transform: translate(1.5px, -1.5px) scale(1.15); }
          svg:hover .filter-bl { transform: translate(-1.5px, 1.5px); opacity: 0.6; }
          svg:hover .filter-br { transform: translate(1.5px, 1.5px); opacity: 0.6; }
        `}</style>
        {/* Top-Left Cell */}
        <rect className="filter-tl" x="4" y="4" width="6" height="6" rx="1.5" />
        
        {/* Top-Right Cell (Magnifying Glass) */}
        <g className="filter-tr">
          <rect x="14" y="4" width="6" height="6" rx="1.5" />
          <line x1="19.2" y1="9.2" x2="21.5" y2="11.5" />
        </g>
        
        {/* Bottom-Left Cell */}
        <rect className="filter-bl" x="4" y="14" width="6" height="6" rx="1.5" />
        
        {/* Bottom-Right Cell */}
        <rect className="filter-br" x="14" y="14" width="6" height="6" rx="1.5" />
      </svg>
    );
  }
);
SearchFilterIcon.displayName = 'SearchFilterIcon';

// Schedule Icon: Standing desk calendar matching the user's reference layout
// Animation: The clock hands spin 360 degrees on hover.
export const ScheduleIcon = forwardRef<SVGSVGElement, PhePhimIconProps>(
  ({ size = 24, className = '', strokeWidth = 2, ...props }, ref) => {
    return (
      <svg
        ref={ref}
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        width={size}
        height={size}
        fill="none"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        className={`phephim-icon ${className}`}
        {...props}
      >
        <style>{`
          .schedule-hands { transition: transform 0.8s cubic-bezier(0.4, 0, 0.2, 1); transform-origin: 13px 14px; }
          svg:hover .schedule-hands { transform: rotate(360deg); }
        `}</style>
        {/* Spiral Binder Rings (4 loops on top) */}
        <circle cx="6.5" cy="4" r="1.2" />
        <circle cx="10" cy="4" r="1.2" />
        <circle cx="13.5" cy="4" r="1.2" />
        <circle cx="17" cy="4" r="1.2" />
        
        {/* Calendar Page (Slanted front face) */}
        <polygon points="5,8 19,8 21,20 7,20" />
        
        {/* Calendar Side Stand (Left folding mechanism) */}
        <polygon points="5,8 2.5,20 7,20" />
        
        {/* Clock Frame centered inside slanted page */}
        <circle cx="13" cy="14" r="4" />
        {/* Clock Hands (90-degree corner centered at 13, 14) */}
        <path className="schedule-hands" d="M13,11.5v2.5h2" />
      </svg>
    );
  }
);
ScheduleIcon.displayName = 'ScheduleIcon';

// Topic Icon: Speech bubble with a hashtag inside representing movie discussion topics
// Animation: Speech bubble scales up and the hashtag rotates slightly on hover.
export const TopicIcon = forwardRef<SVGSVGElement, PhePhimIconProps>(
  ({ size = 24, className = '', strokeWidth = 2, ...props }, ref) => {
    return (
      <svg
        ref={ref}
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        width={size}
        height={size}
        fill="none"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        className={`phephim-icon ${className}`}
        {...props}
      >
        <style>{`
          .topic-bubble { transition: transform 0.3s ease; transform-origin: 12px 10px; }
          .topic-hash { transition: transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1); transform-origin: 12px 10px; }
          svg:hover .topic-bubble { transform: scale(1.05); }
          svg:hover .topic-hash { transform: rotate(15deg); }
        `}</style>
        {/* Chat Bubble Outline */}
        <path
          className="topic-bubble"
          d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"
        />
        {/* Hashtag Lines (Grouped for rotation animation) */}
        <g className="topic-hash">
          {/* Horizontal lines */}
          <line x1="7" y1="8" x2="17" y2="8" />
          <line x1="7" y1="12" x2="17" y2="12" />
          {/* Slanted vertical lines */}
          <line x1="11" y1="6" x2="9" y2="14" />
          <line x1="15" y1="6" x2="13" y2="14" />
        </g>
      </svg>
    );
  }
);
TopicIcon.displayName = 'TopicIcon';

// Comment Icon: Soft, rounded/chubby speech bubble matching the user's reference geometry
// Animation: The three dots blink sequentially like a typing indicator on hover.
export const CommentIcon = forwardRef<SVGSVGElement, PhePhimIconProps>(
  ({ size = 24, className = '', strokeWidth = 2, fill = 'currentColor', ...props }, ref) => {
    const maskId = useId();
    const isFilled = fill !== 'none';

    return (
      <svg
        ref={ref}
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        width={size}
        height={size}
        fill="none"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        className={`phephim-icon ${className}`}
        {...props}
      >
        <style>{`
          @keyframes typing {
            0%, 100% { opacity: 0.3; }
            50% { opacity: 1; }
          }
          @keyframes typing-mask {
            0%, 100% { fill: black; }
            50% { fill: white; }
          }
          .c-dot-1, .c-dot-2, .c-dot-3 { transition: opacity 0.2s, fill 0.2s; }
          svg:hover .c-dot-1 { animation: ${isFilled ? 'typing-mask' : 'typing'} 1s infinite 0s; }
          svg:hover .c-dot-2 { animation: ${isFilled ? 'typing-mask' : 'typing'} 1s infinite 0.2s; }
          svg:hover .c-dot-3 { animation: ${isFilled ? 'typing-mask' : 'typing'} 1s infinite 0.4s; }
        `}</style>
        {isFilled && (
          <defs>
            <mask id={maskId}>
              {/* White area retains the filled shape */}
              <rect x="0" y="0" width="24" height="24" fill="white" />
              {/* Black circles cut out holes */}
              <g transform="translate(1.5, 1.5)">
                <circle className="c-dot-1" cx="6.17" cy="8.83" r="1.7" fill="black" />
                <circle className="c-dot-2" cx="10.5" cy="8.83" r="1.7" fill="black" />
                <circle className="c-dot-3" cx="14.83" cy="8.83" r="1.7" fill="black" />
              </g>
            </mask>
          </defs>
        )}

        <g transform="translate(1.5, 1.5)">
          {isFilled ? (
            /* Filled Bubble with Masked Holes */
            <path
              d="M14.499 0.5H6.50109C3.19363 0.5 0.502686 3.19095 0.502686 6.4984V11.1638C0.502686 14.3596 3.01468 16.9796 6.16784 17.1532V19.9338C6.16784 20.2461 6.42244 20.5 6.73536 20.5C6.88498 20.5 7.02661 20.4407 7.13358 20.3337L7.75875 19.7085C9.40031 18.0666 11.5834 17.1622 13.9054 17.1622H14.499C17.8064 17.1622 20.4974 14.4713 20.4974 11.1638V6.4984C20.4974 3.19095 17.8064 0.5 14.499 0.5Z"
              fill={fill}
              stroke="none"
              mask={`url(#${maskId})`}
            />
          ) : (
            <>
              {/* Outline Bubble */}
              <path
                d="M14.499 0.5H6.50109C3.19363 0.5 0.502686 3.19095 0.502686 6.4984V11.1638C0.502686 14.3596 3.01468 16.9796 6.16784 17.1532V19.9338C6.16784 20.2461 6.42244 20.5 6.73536 20.5C6.88498 20.5 7.02661 20.4407 7.13358 20.3337L7.75875 19.7085C9.40031 18.0666 11.5834 17.1622 13.9054 17.1622H14.499C17.8064 17.1622 20.4974 14.4713 20.4974 11.1638V6.4984C20.4974 3.19095 17.8064 0.5 14.499 0.5Z"
                fill="none"
              />
              {/* Solid Dots inside Outline Bubble */}
              <circle className="c-dot-1" cx="6.17" cy="8.83" r="1.7" fill="currentColor" stroke="none" />
              <circle className="c-dot-2" cx="10.5" cy="8.83" r="1.7" fill="currentColor" stroke="none" />
              <circle className="c-dot-3" cx="14.83" cy="8.83" r="1.7" fill="currentColor" stroke="none" />
            </>
          )}
        </g>
      </svg>
    );
  }
);
CommentIcon.displayName = 'CommentIcon';

export interface VolumeSliderProps extends React.ComponentPropsWithoutRef<'div'> {
  size?: number | string;
}

// VolumeSlider: Dynamic, interactive volume slider component matching the user's reference mockup.
// Renders the volume icon alongside a custom range slider track and thumb.
// Animation: Hovering over the container smoothly expands the slider width and scales up the white thumb dot.
export const VolumeSlider = forwardRef<HTMLDivElement, VolumeSliderProps>(
  ({ size = 20, className = '', style = {}, ...props }, ref) => {
    const [volume, setVolume] = React.useState(0.75);
    const [isMuted, setIsMuted] = React.useState(false);

    const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const val = parseFloat(e.target.value);
      setVolume(val);
      if (val > 0) setIsMuted(false);
    };

    const handleToggleMute = () => {
      setIsMuted(!isMuted);
    };

    const currentPercent = isMuted ? 0 : volume * 100;
    const displayVolume = isMuted ? 0 : volume;

    // Proportional sizing based on the parent size prop (or default 20)
    const numSize = typeof size === 'number' ? size : parseFloat(String(size)) || 20;
    
    // Balanced, capped proportions
    const iconSize = Math.max(16, Math.min(22, numSize * 0.55));
    const sliderWidth = Math.max(90, Math.min(150, numSize * 2.8));
    const sliderHoverWidth = sliderWidth + 20;
    const thumbSize = Math.max(10, Math.min(14, iconSize * 0.6));
    const wrapperHeight = Math.max(32, Math.min(48, numSize * 0.95));

    const renderIcon = () => {
      if (displayVolume === 0) {
        return <VolumeMuteIcon size={iconSize} className="text-white" />;
      }
      return <VolumeUpIcon size={iconSize} className="text-white" />;
    };

    return (
      <div
        ref={ref}
        className={`volume-control-wrapper ${className}`}
        style={{
          ['--wrapper-height' as any]: `${wrapperHeight}px`,
          ['--icon-size' as any]: `${iconSize}px`,
          ['--slider-width' as any]: `${sliderWidth}px`,
          ['--slider-hover-width' as any]: `${sliderHoverWidth}px`,
          ['--thumb-size' as any]: `${thumbSize}px`,
          ...style
        }}
        {...props}
      >
        <style>{`
          .volume-control-wrapper {
            display: inline-flex;
            align-items: center;
            gap: 12px;
            height: var(--wrapper-height);
            padding: 0 14px;
            background: rgba(0, 0, 0, 0.4);
            border: 1px solid rgba(255, 255, 255, 0.08);
            border-radius: 9999px;
            backdrop-filter: blur(8px);
            user-select: none;
            transition: all 0.3s cubic-bezier(0.25, 0.8, 0.25, 1);
          }
          .volume-control-wrapper:hover {
            background: rgba(255, 255, 255, 0.08);
            border-color: rgba(255, 255, 255, 0.15);
            box-shadow: 0 4px 20px rgba(0, 0, 0, 0.4);
          }
          .volume-btn {
            background: none;
            border: none;
            padding: 0;
            cursor: pointer;
            display: flex;
            align-items: center;
            justify-content: center;
            transition: transform 0.2s ease;
          }
          .volume-btn:hover {
            transform: scale(1.1);
          }
          .volume-btn:active {
            transform: scale(0.95);
          }
          .volume-input-slider {
            -webkit-appearance: none !important;
            appearance: none !important;
            width: var(--slider-width);
            height: 3px;
            border-radius: 9999px;
            outline: none;
            cursor: pointer;
            transition: all 0.2s ease;
            position: relative;
            background: rgba(255, 255, 255, 0.2);
          }
          .volume-control-wrapper:hover .volume-input-slider {
            width: var(--slider-hover-width);
            height: 4px;
          }
          .volume-input-slider::-webkit-slider-thumb {
            -webkit-appearance: none !important;
            appearance: none !important;
            width: var(--thumb-size);
            height: var(--thumb-size);
            border-radius: 50%;
            background: #ffffff;
            box-shadow: 0 0 6px rgba(0, 0, 0, 0.6);
            cursor: pointer;
            transform: scale(0.85);
            transition: transform 0.2s cubic-bezier(0.34, 1.56, 0.64, 1), background-color 0.2s;
          }
          .volume-control-wrapper:hover .volume-input-slider::-webkit-slider-thumb {
            transform: scale(1.1);
          }
          .volume-input-slider::-webkit-slider-thumb:hover {
            background: #ffffff;
            transform: scale(1.3) !important;
          }
          .volume-input-slider::-moz-range-thumb {
            width: var(--thumb-size);
            height: var(--thumb-size);
            border-radius: 50%;
            background: #ffffff;
            border: none;
            box-shadow: 0 0 6px rgba(0, 0, 0, 0.6);
            cursor: pointer;
            transform: scale(0.85);
            transition: transform 0.2s cubic-bezier(0.34, 1.56, 0.64, 1), background-color 0.2s;
          }
          .volume-control-wrapper:hover .volume-input-slider::-moz-range-thumb {
            transform: scale(1.1);
          }
          .volume-input-slider::-moz-range-thumb:hover {
            background: #ffffff;
            transform: scale(1.3) !important;
          }
        `}</style>

        <button className="volume-btn" onClick={handleToggleMute} title={isMuted ? "Unmute" : "Mute"}>
          {renderIcon()}
        </button>

        <input
          type="range"
          min="0"
          max="1"
          step="0.05"
          value={displayVolume}
          onChange={handleVolumeChange}
          className="volume-input-slider"
          style={{
            background: `linear-gradient(to right, white 0%, white ${currentPercent}%, rgba(255, 255, 255, 0.2) ${currentPercent}%, rgba(255, 255, 255, 0.2) 100%)`
          }}
        />
      </div>
    );
  }
);
VolumeSlider.displayName = 'VolumeSlider';
