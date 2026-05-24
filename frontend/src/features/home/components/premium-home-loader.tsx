import React from 'react';
import MovieHomeClient from './movie-home-client';

interface PremiumHomeLoaderProps {
  topBanners: any[];
  children?: React.ReactNode;
}

export default function PremiumHomeLoader({ topBanners, children }: PremiumHomeLoaderProps) {
  return (
    <MovieHomeClient topBanners={topBanners}>
      {children}
    </MovieHomeClient>
  );
}
