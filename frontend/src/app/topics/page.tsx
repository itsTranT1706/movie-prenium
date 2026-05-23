import { serverApi } from '@/shared/lib/api/server';
import Link from 'next/link';
import { StageSpotlight } from '@/shared/components/ui/stage-spotlight';
import { GENRES } from '@/shared/constants/filter-options';
import { 
  Film, 
  Tv, 
  Flame, 
  Star, 
  Calendar, 
  Gamepad2, 
  Globe, 
  Heart, 
  Ghost, 
  Sword, 
  Zap, 
  Music, 
  Theater,
  Laugh,
  Search,
  Compass,
  User,
  History,
  Info
} from 'lucide-react';

/**
 * Map list keys to icons and colors
 */
const TOPIC_STYLES: Record<string, { icon: any, gradient: string }> = {
  'TOP_10': { icon: Flame, gradient: 'from-orange-600 to-red-600' },
  'THEATER': { icon: Theater, gradient: 'from-blue-600 to-indigo-700' },
  'UPCOMING': { icon: Calendar, gradient: 'from-emerald-500 to-teal-700' },
  'ANIME': { icon: Zap, gradient: 'from-purple-600 to-pink-600' },
  'KOREA_MOVIES': { icon: Globe, gradient: 'from-rose-500 to-red-600' },
  'CHINA_MOVIES': { icon: Globe, gradient: 'from-amber-500 to-orange-600' },
  'USUK_MOVIES': { icon: Globe, gradient: 'from-sky-500 to-blue-600' },
  'ACTION': { icon: Sword, gradient: 'from-red-600 to-orange-700' },
  'COMEDY': { icon: Laugh, gradient: 'from-yellow-400 to-orange-500' },
  'HORROR': { icon: Ghost, gradient: 'from-slate-800 to-slate-950' },
  'ROMANCE': { icon: Heart, gradient: 'from-pink-400 to-rose-500' },
};

const FALLBACK_STYLES = [
  { icon: Film, gradient: 'from-blue-500 to-cyan-500' },
  { icon: Tv, gradient: 'from-indigo-500 to-purple-500' },
  { icon: Star, gradient: 'from-amber-400 to-yellow-500' },
  { icon: Compass, gradient: 'from-emerald-400 to-green-600' },
];

export default async function TopicsPage() {
  const lists = await serverApi.getCuratedLists();
  
  // List of keys and layout types to exclude
  const excludedKeys = ['KOREA_MOVIES', 'CHINA_MOVIES', 'USUK_MOVIES', 'UPCOMING', 'ANIME'];
  const excludedLayouts = ['COUNTRY_ROW', 'UPCOMING', 'ANIME'];

  const displayLists = lists.filter(l => 
    !excludedKeys.includes(l.key) && 
    !excludedLayouts.includes(l.layoutType)
  );

  return (
    <main className="relative min-h-screen bg-[#0a0a0a] pt-24 pb-20 px-4 sm:px-6 lg:px-8 overflow-hidden">
      {/* Cinematic Spotlight Effect */}
      <StageSpotlight color="pink" intensity="high" />

      <div className="max-w-7xl mx-auto relative z-10">
        {/* Curated Lists Section */}
        <div className="flex items-center gap-4 mb-10">
          <div className="w-1.5 h-10 bg-red-600 rounded-full shadow-[0_0_20px_rgba(220,38,38,0.6)]" />
          <h1 className="text-3xl md:text-4xl font-black text-white tracking-tight uppercase drop-shadow-[0_0_15px_rgba(255,255,255,0.1)]">
            Tất cả chủ đề quan tâm
          </h1>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-5 mb-16">
          {displayLists.map((list, index) => {
            const style = TOPIC_STYLES[list.key] || FALLBACK_STYLES[index % FALLBACK_STYLES.length];
            
            return (
              <Link
                key={list.id}
                href={`/movies/curated/${list.key}`}
                className="group relative h-40 rounded-2xl overflow-hidden transition-all duration-500 hover:scale-[1.03] hover:shadow-[0_20px_40px_rgba(0,0,0,0.4)]"
              >
                <div className={`absolute inset-0 bg-gradient-to-br ${style.gradient} opacity-90 group-hover:opacity-100 transition-opacity`} />
                <div className="absolute top-0 right-0 -mr-8 -mt-8 w-32 h-32 bg-white/10 rounded-full blur-3xl group-hover:bg-white/20 transition-all duration-500" />
                
                <div className="relative h-full p-6 flex flex-col items-center justify-center text-center z-10">
                  <h3 className="text-xl font-bold text-white leading-tight mb-2 group-hover:scale-105 transition-transform duration-300 drop-shadow-lg">
                    {list.title}
                  </h3>
                  <div className="h-[2px] w-8 bg-white/30 mb-2 group-hover:w-12 transition-all duration-300" />
                  <p className="text-white/80 text-[11px] font-black uppercase tracking-[0.25em]">
                    {list.moviesCount || 0} Phim
                  </p>
                </div>
                
                <div className="absolute inset-0 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000 bg-gradient-to-r from-transparent via-white/10 to-transparent skew-x-12" />
              </Link>
            );
          })}
        </div>
      </div>
    </main>
  );
}
