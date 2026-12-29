import { Play } from 'lucide-react';

interface EpisodeDetails {
    number: number;
    name?: string;
    thumbnail?: string;
}

/** Only our own episodes have a name or a picture. A list without any keeps its plain buttons. */
export const hasDetails = (episodes: EpisodeDetails[]) => episodes.some((e) => e.name || e.thumbnail);

/** Inside of the link to an episode: its picture (or that of the movie), number and name. */
export function EpisodeCard({ episode, isActive, fallbackImage }: { episode: EpisodeDetails; isActive: boolean; fallbackImage?: string }) {
    const image = episode.thumbnail || fallbackImage;
    return (
        <>
            <span className={`relative block aspect-video w-full overflow-hidden rounded bg-zinc-900 ring-1 transition-all ${isActive ? 'ring-2 ring-white' : 'ring-white/10 group-hover:ring-white/40'}`}>
                {image && <img src={image} alt="" loading="lazy" className="h-full w-full object-cover" />}
                <span className={`absolute inset-0 flex items-center justify-center bg-black/40 transition-opacity ${isActive ? '' : 'opacity-0 group-hover:opacity-100'}`}>
                    <Play className="h-6 w-6 fill-white text-white" />
                </span>
            </span>
            <span className={`mt-2 block text-xs font-bold ${isActive ? 'text-white' : 'text-zinc-300 group-hover:text-white'}`}>Tập {episode.number}</span>
            {episode.name && <span className="mt-0.5 line-clamp-2 text-xs font-normal normal-case tracking-normal text-zinc-400">{episode.name}</span>}
        </>
    );
}
