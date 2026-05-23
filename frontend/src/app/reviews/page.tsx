'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function ReviewsRedirect() {
  const router = useRouter();
  useEffect(() => {
    router.replace('/');
  }, [router]);

  return (
    <div className="min-h-screen bg-[#07070a] flex items-center justify-center text-slate-400 text-xs">
      Đang chuyển hướng...
    </div>
  );
}
