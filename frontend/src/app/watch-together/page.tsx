import { Suspense } from 'react';
import { WatchTogetherLanding } from './landing-client';

export default function WatchTogetherPage() {
    return (
        <Suspense fallback={
            <div className="flex h-screen items-center justify-center bg-black text-white">
                <div className="h-8 w-8 animate-spin rounded-full border-4 border-red-500 border-t-transparent"></div>
            </div>
        }>
            <WatchTogetherLanding />
        </Suspense>
    );
}
