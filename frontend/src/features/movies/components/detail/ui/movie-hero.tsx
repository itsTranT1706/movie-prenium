import { useState, useEffect } from "react";
import {
  motion,
  useScroll,
  useTransform,
  AnimatePresence,
} from "framer-motion";
import {
  Play,
  Check,
  Heart,
  Bell,
  BellRing,
  Clock,
  Loader2,
} from "lucide-react";
import {
  NavigationLink,
  ExpandableText,
  MovieMetaBadges,
  GenreTags,
  AddToWatchlistButton,
  PhePhimTooltip,
  MovieStatusBadge,
} from "@/shared/components/ui";
import { getRandomImage } from "@/shared/lib/utils/image-utils";
import { getWatchUrlId } from "@/shared/lib/utils/movie-url";
import { cn } from "@/shared/lib/utils";
import { CommunityPulse } from "../../community-pulse";
import { Gallery3DCarousel } from "../../gallery-3d-carousel";

interface MovieHeroProps {
  movie: any;
  seasons: any[];
  comments: any[];
  isFavorite: boolean;
  isLoadingFavorite: boolean;
  toggleFavorite: () => Promise<void> | void;
  notifyOnNewEpisode: boolean;
  notifyWhenAvailable: boolean;
  isLoadingNotify: boolean;
  toggleNotification: () => void;
  toggleAvailabilityNotification: () => void;

  // from custom hook
  isUpcoming: boolean;
  progressPercent: number;
  continueWatchUrl: string;
  continueLabel: { epText: string; timeText: string } | null;
  watchProgress: any;
  particles: any[];
  triggerExplosion: () => void;

  // screen size detection
  isMdOrLarger: boolean;
  mounted: boolean;
}

export function MovieHero({
  movie,
  seasons,
  comments,
  isFavorite,
  isLoadingFavorite,
  toggleFavorite,
  notifyOnNewEpisode,
  notifyWhenAvailable,
  isLoadingNotify,
  toggleNotification,
  toggleAvailabilityNotification,
  isUpcoming,
  progressPercent,
  continueWatchUrl,
  continueLabel,
  watchProgress,
  particles,
  triggerExplosion,
  isMdOrLarger,
  mounted,
}: MovieHeroProps) {
  const { scrollY } = useScroll();
  const scale = useTransform(scrollY, [0, 500], [1, 1.15]);

  const [displayBackdrop, setDisplayBackdrop] = useState(
    movie.backdropUrl || movie.posterUrl,
  );
  const [displayPoster, setDisplayPoster] = useState(movie.posterUrl);

  const [isJustAdded, setIsJustAdded] = useState(false);
  const [showBellTooltip, setShowBellTooltip] = useState(false);

  useEffect(() => {
    setDisplayBackdrop(
      getRandomImage(movie.backdrops, movie.backdropUrl || movie.posterUrl),
    );
    setDisplayPoster(getRandomImage(movie.posters, movie.posterUrl));
  }, [movie]);

  useEffect(() => {
    const isTVSeries =
      movie.mediaType === "TV" ||
      movie.mediaType === "tv" ||
      movie.mediaType === "series" ||
      (seasons && seasons.length > 0);
    const shouldShowBell = isTVSeries || isUpcoming;
    if (isFavorite && isJustAdded && shouldShowBell) {
      setShowBellTooltip(true);
      const timer = setTimeout(() => setShowBellTooltip(false), 6000);
      setIsJustAdded(false);
      return () => clearTimeout(timer);
    }
  }, [isFavorite, isJustAdded, seasons, isUpcoming, movie.mediaType]);

  const handleToggleFavorite = async () => {
    if (!isFavorite) {
      setIsJustAdded(true);
      triggerExplosion();
    } else {
      setIsJustAdded(false);
    }
    await toggleFavorite();
  };

  return (
    <>
      <div className="relative h-[60vh] md:h-[70vh] lg:h-[80vh]">
        <div className="absolute inset-0">
          <img
            src={displayBackdrop}
            alt={movie.title}
            className="w-full h-full object-cover"
          />
        </div>
        <div
          className="hidden md:block absolute inset-y-0 right-0 w-full md:w-full pointer-events-none mix-blend-overlay z-0 opacity-100"
          style={{
            backgroundImage: `radial-gradient(circle, rgba(0, 0, 0, 0.4) 1px, transparent 1px), radial-gradient(circle, rgba(255, 255, 255, 0.15) 1px, transparent 1px)`,
            backgroundSize: "4px 4px, 4px 4px",
            backgroundPosition: "0 0, 2px 2px",
            mixBlendMode: "overlay",
            opacity: 0.4,
            maskImage: `radial-gradient(circle at 50% 50%, transparent 0%, black 100%)`,
            WebkitMaskImage: `radial-gradient(circle at 50% 50%, transparent 0%, black 100%)`,
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-black/60 via-black/40 to-transparent md:from-black md:via-black/80" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0a0a0a] via-transparent to-black/30" />
        <motion.div
          style={{ scale }}
          className="absolute bottom-0 left-1/2 -translate-x-1/2 translate-y-1/3 md:hidden z-20 origin-bottom"
        >
          <img
            src={displayPoster}
            alt={movie.title}
            className="w-28 h-auto rounded-xl shadow-2xl ring-2 ring-black/50"
          />
        </motion.div>
      </div>

      <div className="relative pt-16 md:pt-0 md:-mt-32 lg:-mt-40 z-10">
        <div className="container mx-auto max-w-[1200px] px-4 md:px-6">
          <div className="flex flex-col lg:flex-row gap-6">
            <div className="hidden lg:block flex-shrink-0 w-[200px]">
              <img
                src={displayPoster}
                alt={movie.title}
                className="w-full rounded-lg shadow-2xl"
              />
            </div>
            <div className="flex-1 min-w-0 text-center md:text-left">
              <h1 className="text-2xl md:text-3xl lg:text-4xl font-black text-white mb-2 md:mb-3">
                {movie.title}
              </h1>
              {movie.originalTitle && movie.originalTitle !== movie.title && (
                <p className="text-base md:text-lg text-zinc-400 mb-2 md:mb-3">
                  {movie.originalTitle}
                </p>
              )}

              <MovieMetaBadges
                rating={movie.rating}
                releaseDate={movie.releaseDate}
                duration={movie.duration}
                quality={movie.quality}
                isBilingual={movie.isBilingual}
                className="flex-nowrap md:flex-wrap justify-center md:justify-start overflow-x-auto pb-2 md:pb-0 scrollbar-hide mb-4"
              />
              <GenreTags
                genres={movie.genres}
                className="flex-nowrap md:flex-wrap justify-center md:justify-start overflow-x-auto pb-2 md:pb-0 scrollbar-hide"
              />

              <div className="flex justify-center md:justify-start mt-2 mb-4">
                <MovieStatusBadge
                  status={movie.status}
                  episodeCurrent={movie.episodeCurrent}
                />
              </div>

              {movie.description && (
                <ExpandableText
                  content={movie.description}
                  className="mb-6 max-w-xl mx-auto md:mx-0 text-center md:text-left"
                />
              )}

              <div className="flex flex-col sm:flex-row gap-3 mb-6">
                {seasons && seasons.length > 0 && getWatchUrlId(movie) ? (
                  watchProgress && continueLabel && !watchProgress.completed ? (
                    <NavigationLink
                      href={continueWatchUrl}
                      className="relative flex items-center justify-center gap-2.5 px-6 py-3 md:py-2.5 bg-white text-black font-bold text-sm rounded-lg md:rounded hover:bg-gray-200 transition-colors w-full sm:w-auto overflow-hidden group"
                    >
                      <span
                        className="absolute bottom-0 left-0 h-[3px] bg-[#e50914] transition-all duration-300"
                        style={{ width: `${progressPercent}%` }}
                      />
                      <span className="absolute bottom-0 left-0 h-[3px] w-full bg-black/20" />
                      <Play className="w-4 h-4 fill-black shrink-0" />
                      <span className="flex flex-col items-start leading-tight">
                        <span className="text-[13px] font-black">
                          Tiếp tục xem
                          {continueLabel.epText
                            ? ` ${continueLabel.epText}`
                            : ""}
                        </span>
                        {continueLabel.timeText && (
                          <span className="text-[10px] font-semibold text-black/60 -mt-0.5">
                            {continueLabel.timeText}
                          </span>
                        )}
                      </span>
                    </NavigationLink>
                  ) : (
                    <NavigationLink
                      href={`/watch/${getWatchUrlId(movie)}`}
                      className="flex items-center justify-center gap-2 px-6 py-3 md:py-2.5 bg-white text-black font-bold text-sm rounded-lg md:rounded hover:bg-gray-200 transition-colors w-full sm:w-auto"
                    >
                      <Play className="w-5 h-5 fill-black" />
                      <span>Xem ngay</span>
                    </NavigationLink>
                  )
                ) : (
                  <button
                    disabled
                    className="flex items-center justify-center gap-2 px-6 py-3 md:py-2.5 bg-white/10 text-white/50 font-bold text-sm rounded-lg md:rounded cursor-not-allowed w-full sm:w-auto border border-white/5"
                  >
                    <Clock className="w-5 h-5" />
                    <span>Sắp chiếu</span>
                  </button>
                )}

                {isMdOrLarger && (
                  <div className="flex flex-row gap-3 items-center">
                    <PhePhimTooltip
                      text={isFavorite ? "Bỏ yêu thích" : "Yêu thích"}
                      widthClass="w-max whitespace-nowrap"
                    >
                      <button
                        onClick={handleToggleFavorite}
                        disabled={isLoadingFavorite}
                        className={`cursor-pointer flex items-center justify-center w-[52px] h-[52px] md:w-11 md:h-11 rounded-full transition-all shrink-0 border-2 relative ${isFavorite ? "bg-transparent text-white border-white hover:bg-white/10" : "bg-transparent text-white hover:bg-white/10 border-white/20 hover:border-white/50"} disabled:opacity-50 disabled:cursor-not-allowed`}
                      >
                        {isLoadingFavorite || !mounted ? (
                          <Loader2 className="w-5 h-5 animate-spin" />
                        ) : isFavorite ? (
                          <Check className="w-5 h-5" />
                        ) : (
                          <Heart className="w-5 h-5" />
                        )}
                        {particles.map((p) => {
                          const rad = (p.angle * Math.PI) / 180;
                          const x = Math.cos(rad) * p.distance;
                          const y = Math.sin(rad) * p.distance;
                          return (
                            <span
                              key={p.id}
                              className={cn(
                                "absolute rounded-full pointer-events-none animate-particle-pop z-[1000]",
                                p.color,
                              )}
                              style={
                                {
                                  left: "50%",
                                  top: "50%",
                                  width: `${p.size}px`,
                                  height: `${p.size}px`,
                                  marginLeft: `${-p.size / 2}px`,
                                  marginTop: `${-p.size / 2}px`,
                                  "--pop-x": `${x}px`,
                                  "--pop-y": `${y}px`,
                                  animationDelay: `${p.delay}s`,
                                } as React.CSSProperties
                              }
                            />
                          );
                        })}
                      </button>
                    </PhePhimTooltip>

                    <PhePhimTooltip
                      text="Danh sách xem"
                      widthClass="w-max whitespace-nowrap"
                    >
                      <AddToWatchlistButton movie={movie} variant="circle" />
                    </PhePhimTooltip>

                    {isFavorite &&
                      (movie.mediaType === "TV" ||
                        movie.mediaType === "tv" ||
                        movie.mediaType === "series" ||
                        (seasons && seasons.length > 0) ||
                        isUpcoming) && (
                        <div className="relative w-[52px] h-[52px] md:w-11 md:h-11 shrink-0">
                          <AnimatePresence>
                            {showBellTooltip && (
                              <motion.div
                                initial={{ opacity: 0, y: 8, scale: 0.95 }}
                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                exit={{ opacity: 0, y: 6, scale: 0.95 }}
                                transition={{
                                  type: "spring",
                                  stiffness: 450,
                                  damping: 16,
                                  delay: 0.5,
                                }}
                                onClick={() => setShowBellTooltip(false)}
                                className="absolute bottom-full mb-3 left-0 md:left-1/2 md:-translate-x-1/2 z-50 w-max whitespace-nowrap bg-[#1a1a1a]/95 backdrop-blur-md text-zinc-200 font-medium text-xs px-3.5 py-2 rounded-lg border border-white/10 shadow-[0_8px_30px_rgba(0,0,0,0.85)] cursor-pointer select-none flex items-center gap-1.5"
                              >
                                <span>
                                  {isUpcoming
                                    ? "Bật nhận thông báo khi phim ra mắt nhé 🔔"
                                    : "Bật nhận thông báo tập mới nhé 🔔"}
                                </span>
                                <div className="absolute top-full left-[20px] md:left-1/2 md:-translate-x-1/2 border-x-[6px] border-x-transparent border-t-[6px] border-t-[#1a1a1a]/95" />
                              </motion.div>
                            )}
                          </AnimatePresence>
                          <PhePhimTooltip
                            text={
                              isUpcoming
                                ? notifyWhenAvailable
                                  ? "Tắt thông báo phim ra mắt"
                                  : "Bật thông báo phim ra mắt"
                                : notifyOnNewEpisode
                                  ? "Tắt thông báo tập mới"
                                  : "Bật thông báo tập mới"
                            }
                            widthClass="w-max whitespace-nowrap"
                          >
                            <motion.button
                              initial={{ scale: 0.8, opacity: 0 }}
                              animate={{ scale: 1, opacity: 1 }}
                              transition={{
                                type: "spring",
                                stiffness: 450,
                                damping: 16,
                              }}
                              onClick={() => {
                                if (isUpcoming)
                                  toggleAvailabilityNotification();
                                else toggleNotification();
                                setShowBellTooltip(false);
                              }}
                              disabled={isLoadingNotify || !mounted}
                              className={`group cursor-pointer relative flex items-center justify-center w-[52px] h-[52px] md:w-11 md:h-11 rounded-lg md:rounded-full shrink-0 transition-colors duration-300 ${(isUpcoming ? notifyWhenAvailable : notifyOnNewEpisode) ? "bg-red-500/10 border border-red-500/30 hover:bg-red-500/20 hover:border-red-500/50 shadow-[0_0_15px_rgba(239,68,68,0.15)]" : "bg-white/10 hover:bg-white/20 border border-white/10"} disabled:opacity-50 disabled:cursor-not-allowed`}
                            >
                              {isLoadingNotify ? (
                                <Loader2 className="w-5 h-5 animate-spin text-white" />
                              ) : (
                                  isUpcoming
                                    ? notifyWhenAvailable
                                    : notifyOnNewEpisode
                                ) ? (
                                <>
                                  <span className="absolute inset-0 rounded-lg md:rounded-full animate-ping opacity-15 bg-red-500"></span>
                                  <BellRing className="w-5 h-5 text-red-500 drop-shadow-md group-hover:scale-110 transition-transform" />
                                </>
                              ) : (
                                <Bell className="w-5 h-5 text-white/70 group-hover:text-white group-hover:rotate-12 transition-transform" />
                              )}
                            </motion.button>
                          </PhePhimTooltip>
                        </div>
                      )}
                  </div>
                )}
              </div>

              {!isMdOrLarger &&
                (movie.director || movie.country || movie.cast) && (
                  <div className="space-y-2 text-sm max-w-xl mb-6">
                    {movie.country &&
                      (Array.isArray(movie.country)
                        ? movie.country.length > 0
                        : movie.country) && (
                        <div className="text-gray-400 flex gap-1">
                          <span className="text-gray-500 shrink-0">
                            Quốc gia:
                          </span>
                          <span className="text-white">
                            {Array.isArray(movie.country)
                              ? movie.country.join(", ")
                              : movie.country}
                          </span>
                        </div>
                      )}
                    {movie.director && (
                      <div className="text-gray-400 flex gap-1">
                        <span className="text-gray-500 shrink-0">
                          Đạo diễn:
                        </span>
                        <span
                          className="text-white"
                          dangerouslySetInnerHTML={{ __html: movie.director }}
                        />
                      </div>
                    )}
                    {movie.cast && (
                      <div className="text-gray-400 flex gap-1">
                        <span className="text-gray-500 shrink-0">
                          Diễn viên:
                        </span>
                        <span
                          className="text-white"
                          dangerouslySetInnerHTML={{
                            __html: Array.isArray(movie.cast)
                              ? movie.cast.join(", ")
                              : movie.cast,
                          }}
                        />
                      </div>
                    )}
                  </div>
                )}

              {!isMdOrLarger && (
                <div className="flex flex-row gap-3 items-center w-full justify-start gap-0 py-2 border-y border-white/5">
                  <button
                    onClick={handleToggleFavorite}
                    disabled={isLoadingFavorite}
                    className={cn(
                      "flex flex-col items-center justify-center gap-1.5 px-6 py-2 transition-colors shrink-0",
                      isFavorite ? "text-white" : "text-gray-400",
                    )}
                  >
                    <div className="relative">
                      {isLoadingFavorite || !mounted ? (
                        <Loader2 className="w-6 h-6 animate-spin" />
                      ) : isFavorite ? (
                        <Check className="w-6 h-6" />
                      ) : (
                        <Heart className="w-6 h-6" />
                      )}
                      {particles.map((p) => {
                        const rad = (p.angle * Math.PI) / 180;
                        const x = Math.cos(rad) * p.distance;
                        const y = Math.sin(rad) * p.distance;
                        return (
                          <span
                            key={p.id}
                            className={cn(
                              "absolute rounded-full pointer-events-none animate-particle-pop z-[1000]",
                              p.color,
                            )}
                            style={
                              {
                                left: "50%",
                                top: "50%",
                                width: `${p.size}px`,
                                height: `${p.size}px`,
                                marginLeft: `${-p.size / 2}px`,
                                marginTop: `${-p.size / 2}px`,
                                "--pop-x": `${x}px`,
                                "--pop-y": `${y}px`,
                                animationDelay: `${p.delay}s`,
                              } as React.CSSProperties
                            }
                          />
                        );
                      })}
                    </div>
                    <span className="text-[10px] font-medium whitespace-nowrap">
                      {isFavorite ? "Đã thích" : "Yêu thích"}
                    </span>
                  </button>
                  <AddToWatchlistButton
                    movie={movie}
                    variant="netflix-tab"
                    className="px-6"
                  />
                  {isFavorite &&
                    (movie.mediaType === "TV" ||
                      movie.mediaType === "tv" ||
                      movie.mediaType === "series" ||
                      (seasons && seasons.length > 0) ||
                      isUpcoming) && (
                      <button
                        onClick={() => {
                          if (isUpcoming) toggleAvailabilityNotification();
                          else toggleNotification();
                          setShowBellTooltip(false);
                        }}
                        disabled={isLoadingNotify || !mounted}
                        className={cn(
                          "flex flex-col items-center justify-center gap-1.5 px-6 py-2 transition-colors shrink-0 relative",
                          (
                            isUpcoming
                              ? notifyWhenAvailable
                              : notifyOnNewEpisode
                          )
                            ? "text-red-500"
                            : "text-gray-400",
                        )}
                      >
                        {isLoadingNotify ? (
                          <Loader2 className="w-6 h-6 animate-spin" />
                        ) : (
                            isUpcoming
                              ? notifyWhenAvailable
                              : notifyOnNewEpisode
                          ) ? (
                          <BellRing className="w-6 h-6" />
                        ) : (
                          <Bell className="w-6 h-6" />
                        )}
                        <span className="text-[10px] font-medium whitespace-nowrap">
                          Thông báo
                        </span>
                      </button>
                    )}
                </div>
              )}

              {isMdOrLarger &&
                (movie.director || movie.country || movie.cast) && (
                  <div className="space-y-2 text-sm max-w-xl mb-6">
                    {movie.country &&
                      (Array.isArray(movie.country)
                        ? movie.country.length > 0
                        : movie.country) && (
                        <div className="text-gray-400 flex gap-1">
                          <span className="text-gray-500 shrink-0">
                            Quốc gia:
                          </span>
                          <span className="text-white">
                            {Array.isArray(movie.country)
                              ? movie.country.join(", ")
                              : movie.country}
                          </span>
                        </div>
                      )}
                    {movie.director && (
                      <div className="text-gray-400 flex gap-1">
                        <span className="text-gray-500 shrink-0">
                          Đạo diễn:
                        </span>
                        <span
                          className="text-white"
                          dangerouslySetInnerHTML={{ __html: movie.director }}
                        />
                      </div>
                    )}
                    {movie.cast && (
                      <div className="text-gray-400 flex gap-1">
                        <span className="text-gray-500 shrink-0">
                          Diễn viên:
                        </span>
                        <span
                          className="text-white"
                          dangerouslySetInnerHTML={{
                            __html: Array.isArray(movie.cast)
                              ? movie.cast.join(", ")
                              : movie.cast,
                          }}
                        />
                      </div>
                    )}
                  </div>
                )}
            </div>

            {/* Right Column: Community Pulse & Trailer Carousel */}
            <div className="hidden lg:flex flex-col gap-4 w-[450px] xl:w-[500px] flex-shrink-0 overflow-visible">
              {isMdOrLarger && (
                <>
                  <CommunityPulse movie={movie} comments={comments} />
                  
                  {/* 3D Gallery Carousel */}
                  <div className="mt-4 overflow-visible">
                    <Gallery3DCarousel items={[
                      ...(movie.trailerUrl ? [{ id: 'trailer', type: 'video' as const, url: movie.trailerUrl, title: 'Trailer', rating: movie.rating, category: movie.genres?.[0], duration: '2:30' }] : []),
                      ...(movie.backdrops?.slice(0, 5).map((url: string, i: number) => ({ id: `backdrop-${i}`, type: 'image' as const, url: url, title: `Backdrop ${i + 1}`, rating: movie.rating, category: movie.genres?.[0] })) || []),
                      ...(!movie.backdrops?.length ? [{ id: 'poster', type: 'image' as const, url: movie.posterUrl, title: movie.title, rating: movie.rating }] : [])
                    ]} />
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
