import { Fragment } from 'react';
import { Calendar, Clock, Languages, Trophy } from 'lucide-react';
import { ageLabel, allScores, awardsText, type FilmInfo } from '@/shared/lib/film-info';
import { MatchScore } from './match-score';
import { ScoreName } from './score-name';

interface MovieMetaBadgesProps {
    /** Set to show how well the movie fits the viewer. Movies we host only. */
    movieId?: string;
    rating?: number;
    releaseDate?: string;
    duration?: number;
    quality?: string;
    isBilingual?: boolean;
    isExclusive?: boolean;
    info?: FilmInfo;
    className?: string;
}

/** Outline only: the picture behind shows through. */
export const BOX = 'inline-flex items-center gap-2 border border-white/35 text-white whitespace-nowrap';
const BADGE = `${BOX} h-[22px] md:h-6 px-2 md:px-2.5 rounded-md text-xs md:text-[13px] font-bold`;
const Divider = () => <span aria-hidden className="w-px h-4 bg-white/20" />;

/** A movie we host: what it is on the first line, what others think of it on the second. */
function HostedMetaBadges({ movieId, rating, releaseDate, duration, quality: listed, isBilingual, info, className = '' }: MovieMetaBadgesProps) {
    const age = ageLabel({ isExclusive: true, info });
    // Our own copy may be better or worse than the one the catalog lists.
    const quality = info?.quality ?? listed;
    const facts = [
        releaseDate && String(new Date(releaseDate).getFullYear()),
        duration && `${duration >= 60 ? `${Math.floor(duration / 60)}h ` : ''}${duration % 60}m`,
    ].filter(Boolean);
    const hasBoxes = !!(age || quality || isBilingual);
    return (
        <div className={`space-y-3 ${className}`}>
            <div className="flex flex-wrap items-center [justify-content:inherit] gap-x-3 gap-y-2">
                {movieId && <MatchScore movieId={movieId} />}
                {facts.map((fact, i) => (
                    <Fragment key={fact}>
                        {i > 0 && <Divider />}
                        <span className="text-zinc-300 text-sm md:text-[15px] whitespace-nowrap">{fact}</span>
                    </Fragment>
                ))}
                {facts.length > 0 && hasBoxes && <Divider />}
                {age && <span className={BADGE}>{age}</span>}
                {quality && <span className={BADGE}>{quality}</span>}
                {isBilingual && <span className={BADGE}>Song ngữ</span>}
            </div>
            <div className="flex flex-wrap items-center [justify-content:inherit] gap-x-4 md:gap-x-6 gap-y-2">
                {allScores({ rating, isExclusive: true, info }).map(({ source, value }, i) => (
                    <Fragment key={source}>
                        {i > 0 && source === 'TMDB' && <Divider />}
                        <span className="inline-flex items-center gap-2 md:gap-2.5 text-white text-sm md:text-base font-bold whitespace-nowrap">
                            <ScoreName source={source} value={value} isExclusive className={source === 'TMDB' ? 'h-2 md:h-2.5' : 'h-4 md:h-5'} />
                            {value}
                        </span>
                    </Fragment>
                ))}
            </div>
        </div>
    );
}

export function MovieMetaBadges(props: MovieMetaBadgesProps) {
    if (props.isExclusive) return <HostedMetaBadges {...props} />;
    const { rating, releaseDate, duration, quality, isBilingual, className = '' } = props;
    return (
        <div className={`flex flex-wrap items-center gap-2 md:gap-3 ${className}`}>
            {rating && (
                <span className="flex items-center gap-1.5 px-2 py-0.5 border border-yellow-500/60 rounded text-sm font-bold bg-black/40 text-white shadow-sm">
                    <span className="text-[#f5c518]">IMDb</span>
                    <span>{rating.toFixed(1)}</span>
                </span>
            )}

            {releaseDate && (
                <span className="flex items-center gap-1 text-white text-sm">
                    <Calendar className="w-4 h-4" />
                    {new Date(releaseDate).getFullYear()}
                </span>
            )}

            {duration && (
                <span className="flex items-center gap-1 text-white text-sm">
                    <Clock className="w-4 h-4" />
                    {Math.floor(duration / 60)}h {duration % 60}m
                </span>
            )}

            {quality && (
                <span className="px-2 py-0.5 bg-gradient-to-r from-slate-100 via-yellow-100 to-zinc-300 text-zinc-900 text-xs font-black rounded-sm border-none shadow-sm">
                    {quality}
                </span>
            )}

            {isBilingual && (
                <span className="flex items-center gap-1.5 px-2 py-0.5 rounded-sm border-2 border-white/90 shadow-sm bg-transparent">
                    <Languages className="w-3.5 h-3.5 text-purple-300" />
                    <span className="bg-gradient-to-b from-purple-400 via-slate-200 to-white bg-clip-text text-transparent font-black normal-case text-xs">
                        Song Ngữ
                    </span>
                </span>
            )}
        </div>
    );
}

/** Studio logos come in every colour and shape: all are drawn white, inside a box of one size. */
function Studio({ name, logoPath }: { name: string; logoPath?: string }) {
    if (!logoPath) return <span>{name}</span>;
    // eslint-disable-next-line @next/next/no-img-element -- already small at the source
    return <img src={`https://image.tmdb.org/t/p/w185${logoPath.replace(/\.svg$/, '.png')}`} alt={name} title={name} className="w-16 md:w-[72px] h-5 md:h-[22px] object-contain brightness-0 invert opacity-90" />;
}

/** Tagline, awards, studios and genres of a movie we host. Lines follow the text alignment of the parent. */
export function FilmInfoLines({ info, genres = [], className = '' }: { info?: FilmInfo; genres?: string[]; className?: string }) {
    if (!info?.tagline && !info?.awards && !info?.studios && !genres.length) return null;
    return (
        <div className={`space-y-3 text-sm md:text-[15px] text-white ${className}`}>
            {info?.tagline && <p className="italic text-zinc-400">{info.tagline}</p>}
            {info?.awards && <p className="font-semibold text-amber-400"><Trophy aria-hidden className="inline w-4 h-4 mr-2 -mt-0.5" />{awardsText(info.awards)}</p>}
            {info?.studios && (
                <div className="flex flex-wrap items-center [justify-content:inherit] gap-x-4 gap-y-2">
                    <span className="text-zinc-400">Hãng sản xuất:</span>
                    {info.studios.map((studio) => <Studio key={studio.name} {...studio} />)}
                </div>
            )}
            {genres.length > 0 && <p className="font-medium">{genres.join('  ·  ')}</p>}
        </div>
    );
}
