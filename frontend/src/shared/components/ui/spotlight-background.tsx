import React from 'react';

interface SpotlightBackgroundProps {
  color?: 'pink' | 'blue' | 'green' | 'orange' | 'purple' | 'cyan';
  opacity?: number;
}

const colorMap = {
  pink: {
    gradient: 'rgba(255,0,255,0.25)',
    glow: 'bg-fuchsia-500/20',
  },
  blue: {
    gradient: 'rgba(37,99,235,0.25)',
    glow: 'bg-blue-500/20',
  },
  green: {
    gradient: 'rgba(16,185,129,0.25)',
    glow: 'bg-emerald-500/20',
  },
  orange: {
    gradient: 'rgba(249,115,22,0.25)',
    glow: 'bg-orange-500/20',
  },
  purple: {
    gradient: 'rgba(147,51,234,0.25)',
    glow: 'bg-purple-500/20',
  },
  cyan: {
    gradient: 'rgba(6,182,212,0.25)',
    glow: 'bg-cyan-500/20',
  },
};

export const SpotlightBackground: React.FC<SpotlightBackgroundProps> = ({ 
  color = 'blue', 
  opacity = 0.4 
}) => {
  const styles = colorMap[color];

  return (
    <div 
      className="absolute top-0 left-1/2 -translate-x-1/2 w-[120%] h-[800px] pointer-events-none z-0"
      style={{ opacity }}
    >
      <div 
        className="absolute inset-0" 
        style={{ 
          background: `radial-gradient(circle_at_50%_-20%, ${styles.gradient} 0%, transparent 70%)` 
        }} 
      />
      <div className={`absolute top-0 left-1/2 -translate-x-1/2 w-[1000px] h-[400px] ${styles.glow} blur-[140px] rounded-full`} />
    </div>
  );
};

export default SpotlightBackground;
