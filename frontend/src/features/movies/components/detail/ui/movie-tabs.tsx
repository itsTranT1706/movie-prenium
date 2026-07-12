import { Suspense, use } from 'react';

export function CollectionTabButtonSuspended({ promise, isActive, onClick }: { promise: Promise<any | null>, isActive: boolean, onClick: () => void }) {
    const collection = use(promise);
    if (!collection || !collection.movies || collection.movies.length <= 1) return null;

    return (
        <>
            <div className="w-[1.5px] h-3.5 bg-white/20 self-center mb-3" />
            <button
                onClick={onClick}
                className={`text-base font-bold transition-all relative pb-3 px-2 -mb-[3px] ${
                    isActive
                        ? 'text-white border-b-2 border-white'
                        : 'text-zinc-500 hover:text-white'
                }`}
            >
                Phần liên quan
            </button>
        </>
    );
}

interface MovieTabsProps {
    activeContentTab: 'episodes' | 'cast' | 'gallery' | 'collection';
    setActiveContentTab: (tab: 'episodes' | 'cast' | 'gallery' | 'collection') => void;
    isXlOrLarger: boolean;
    collectionPromise?: Promise<any | null>;
}

export function MovieTabs({ activeContentTab, setActiveContentTab, isXlOrLarger, collectionPromise }: MovieTabsProps) {
    return (
        <div className="flex items-center gap-4 border-b border-white/10 pb-0.5 mb-4 md:mb-8">
            <button
                onClick={() => setActiveContentTab('episodes')}
                className={`text-base font-bold transition-all relative pb-3 px-2 -mb-[3px] ${
                    activeContentTab === 'episodes'
                        ? 'text-white border-b-2 border-white'
                        : 'text-zinc-500 hover:text-white'
                }`}
            >
                Tập phim
            </button>
            
            <div className="w-[1.5px] h-3.5 bg-white/20 self-center mb-3" />

            {/* Desktop: Diễn viên chính | Mobile: Gallery */}
            {isXlOrLarger ? (
                <button
                    onClick={() => setActiveContentTab('cast')}
                    className={`text-base font-bold transition-all relative pb-3 px-2 -mb-[3px] ${
                        activeContentTab === 'cast'
                            ? 'text-white border-b-2 border-white'
                            : 'text-zinc-500 hover:text-white'
                    }`}
                >
                    Diễn viên chính
                </button>
            ) : (
                <button
                    onClick={() => setActiveContentTab('gallery')}
                    className={`text-base font-bold transition-all relative pb-3 px-2 -mb-[3px] ${
                        activeContentTab === 'gallery'
                            ? 'text-white border-b-2 border-white'
                            : 'text-zinc-500 hover:text-white'
                    }`}
                >
                    Gallery
                </button>
            )}
            
            {collectionPromise && (
                <Suspense fallback={null}>
                    <CollectionTabButtonSuspended 
                        promise={collectionPromise} 
                        isActive={activeContentTab === 'collection'} 
                        onClick={() => setActiveContentTab('collection')} 
                    />
                </Suspense>
            )}
        </div>
    );
}
