import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronLeft, ChevronRight, Info, Play, Star } from "lucide-react";
import FavoriteButton from "../SharedComponents/FavoriteButton";
import { getImageUrl } from "../../services/Api";
import { useMovies } from "../../context/MoviesContext";

const SLIDE_MS = 7000;
const COUNT = 9;

// Poster size and spacing grow with the screen.
function useStageSize() {
    const get = () => {
        const w = typeof window === "undefined" ? 1280 : window.innerWidth;
        if (w < 640) return { poster: 150, gap: 104, visible: 1 };
        if (w < 1024) return { poster: 190, gap: 150, visible: 2 };
        return { poster: 230, gap: 190, visible: 3 };
    };
    const [size, setSize] = useState(get);
    useEffect(() => {
        const onResize = () => setSize(get());
        window.addEventListener("resize", onResize);
        return () => window.removeEventListener("resize", onResize);
    }, []);
    return size;
}

const isTyping = (el) => el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.isContentEditable);

// "Spotlight stage": posters stand on a curved stage; the one in the middle
// gets a gold frame and a spotlight. Swipe, arrows or click a poster to turn it.
function SpotlightStage({ items = [], type = "movie", label = "Now showing" }) {
    const { loading, openMedia, genres, tvGenres } = useMovies();
    const navigate = useNavigate();
    const { poster, gap, visible } = useStageSize();
    const [index, setIndex] = useState(0);
    const [paused, setPaused] = useState(false);
    const touchX = useRef(null);
    const sectionRef = useRef(null);

    const featured = items.filter((i) => i.poster_path).slice(0, COUNT);
    const n = featured.length;
    const genreList = type === "movie" ? genres : tvGenres;

    const go = useCallback((step) => n && setIndex((i) => (i + step + n) % n), [n]);

    // Auto-advance; restarts whenever the selection changes.
    useEffect(() => {
        if (paused || n < 2) return;
        const timer = setTimeout(() => go(1), SLIDE_MS);
        return () => clearTimeout(timer);
    }, [paused, n, index, go]);

    // Left/right arrow keys while the stage is on screen.
    useEffect(() => {
        const onKey = (e) => {
            if (isTyping(document.activeElement) || document.querySelector("[role=dialog]")) return;
            const rect = sectionRef.current?.getBoundingClientRect();
            if (!rect || rect.bottom < 100 || rect.top > window.innerHeight - 100) return;
            if (e.key === "ArrowRight") go(1);
            if (e.key === "ArrowLeft") go(-1);
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [go]);

    if (loading || n === 0) {
        return <div className="h-[640px] w-full animate-pulse bg-neutral-900/40 sm:h-[760px]" />;
    }

    const current = featured[index] || featured[0];
    const title = current.title || current.name;
    const date = current.release_date || current.first_air_date || "";
    const genreNames = (current.genre_ids || [])
        .map((id) => genreList.find((g) => g.id === id)?.name)
        .filter(Boolean)
        .slice(0, 2);

    // Shortest distance from the centre, wrapping around the ring.
    const offsetOf = (i) => {
        let d = i - index;
        if (d > n / 2) d -= n;
        if (d < -n / 2) d += n;
        return d;
    };

    return (
        <section
            ref={sectionRef}
            className="relative w-full overflow-hidden pt-24 sm:pt-28"
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
            onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
            onTouchEnd={(e) => {
                if (touchX.current == null) return;
                const dx = e.changedTouches[0].clientX - touchX.current;
                if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
                touchX.current = null;
            }}
            aria-roledescription="carousel"
            aria-label={label}
        >
            {/* Blurred backdrop of the current title, tinted teal */}
            {featured.map((item, i) => (
                <img
                    key={item.id}
                    src={getImageUrl(item.backdrop_path || item.poster_path, "w1280")}
                    alt=""
                    aria-hidden="true"
                    className={`pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover blur-2xl transition-opacity duration-1000 ${
                        i === index ? "opacity-30" : "opacity-0"
                    }`}
                />
            ))}
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/60 via-transparent to-[#010806]" />

            {/* Spotlight cone from above onto the centre poster */}
            <div
                aria-hidden="true"
                className="pointer-events-none absolute left-1/2 top-0 h-[78%] w-[min(560px,90vw)] -translate-x-1/2"
                style={{
                    background:
                        "radial-gradient(50% 60% at 50% 72%, rgba(255,227,154,0.22) 0%, rgba(242,195,90,0.08) 45%, transparent 70%), linear-gradient(to bottom, rgba(255,227,154,0.10), transparent 70%)",
                    clipPath: "polygon(38% 0, 62% 0, 100% 100%, 0 100%)",
                }}
            />

            <div className="relative z-10 mx-auto flex max-w-xl items-center justify-center gap-3 px-6">
                <span className="h-px flex-1 bg-gradient-to-r from-transparent via-[#B57E18] to-[#F2C35A]" />
                <span className="h-1.5 w-1.5 rotate-45 bg-[#F2C35A] shadow-[0_0_8px_rgba(242,195,90,0.8)]" />
                <p className="whitespace-nowrap font-display text-xs font-semibold uppercase tracking-[0.4em] sm:text-sm">
                    <span className="gold-text">{label}</span>
                </p>
                <span className="h-1.5 w-1.5 rotate-45 bg-[#F2C35A] shadow-[0_0_8px_rgba(242,195,90,0.8)]" />
                <span className="h-px flex-1 bg-gradient-to-l from-transparent via-[#B57E18] to-[#F2C35A]" />
            </div>

            {/* STAGE */}
            <div className="relative z-10 mx-auto mt-6" style={{ height: poster * 1.5 + 40, perspective: 1200 }}>
                {featured.map((item, i) => {
                    const d = offsetOf(i);
                    const abs = Math.abs(d);
                    const hidden = abs > visible;
                    const isCenter = d === 0;
                    return (
                        <button
                            key={item.id}
                            onClick={() => (isCenter ? openMedia(item.id, type) : setIndex(i))}
                            aria-label={isCenter ? `More info about ${item.title || item.name}` : `Show ${item.title || item.name}`}
                            tabIndex={hidden ? -1 : 0}
                            className="absolute left-1/2 top-0 transition-all duration-700 ease-[cubic-bezier(.22,.8,.26,1)]"
                            style={{
                                width: poster,
                                marginLeft: -poster / 2,
                                transform: `translateX(${d * gap}px) translateZ(${-abs * 140}px) rotateY(${-d * 22}deg) scale(${isCenter ? 1.06 : 1})`,
                                opacity: hidden ? 0 : isCenter ? 1 : 0.75 - abs * 0.15,
                                zIndex: 20 - abs,
                                filter: isCenter ? "none" : `brightness(${0.75 - abs * 0.1})`,
                                pointerEvents: hidden ? "none" : "auto",
                            }}
                        >
                            <div
                                className={`relative overflow-hidden rounded-xl ${
                                    isCenter ? "p-[2px]" : "border border-white/10"
                                }`}
                                style={
                                    isCenter
                                        ? {
                                              backgroundImage:
                                                  "linear-gradient(115deg,#8A5C0E,#C98F22 25%,#F2C35A 45%,#FFE39A 50%,#E9B444 58%,#B57E18 80%,#7A500B)",
                                              boxShadow: "0 0 0 6px rgba(242,195,90,0.12), 0 30px 60px -10px rgba(0,0,0,0.8)",
                                          }
                                        : undefined
                                }
                            >
                                <img
                                    src={getImageUrl(item.poster_path, "w500")}
                                    alt={item.title || item.name}
                                    className="aspect-[2/3] w-full rounded-[10px] object-cover"
                                    loading={abs <= 1 ? "eager" : "lazy"}
                                />
                            </div>
                            {/* reflection on the stage floor */}
                            <div
                                aria-hidden="true"
                                className="mx-auto mt-2 h-6 w-4/5 rounded-[50%] bg-black/70 blur-md"
                                style={{ opacity: isCenter ? 0.9 : 0.4 }}
                            />
                        </button>
                    );
                })}

                {/* Arrows */}
                <button
                    onClick={() => go(-1)}
                    aria-label="Previous"
                    className="absolute left-2 top-[40%] z-30 hidden h-11 w-11 items-center justify-center rounded-full border border-[#E2A93B]/40 bg-black/50 text-[#F2C35A] backdrop-blur transition hover:border-[#E2A93B] hover:bg-black/70 sm:flex md:left-8"
                >
                    <ChevronLeft size={22} />
                </button>
                <button
                    onClick={() => go(1)}
                    aria-label="Next"
                    className="absolute right-2 top-[40%] z-30 hidden h-11 w-11 items-center justify-center rounded-full border border-[#E2A93B]/40 bg-black/50 text-[#F2C35A] backdrop-blur transition hover:border-[#E2A93B] hover:bg-black/70 sm:flex md:right-8"
                >
                    <ChevronRight size={22} />
                </button>
            </div>

            {/* INFO */}
            <div key={current.id} className="relative z-10 mx-auto max-w-2xl px-4 pb-12 text-center animate-[fadeUp_.6s_ease]">
                <h1 className="font-display text-2xl font-semibold leading-tight tracking-wide text-white sm:text-4xl lg:text-5xl">{title}</h1>
                <div className="mt-3 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-sm text-neutral-300">
                    {date && <span>{date.slice(0, 4)}</span>}
                    {genreNames.map((g) => (
                        <span key={g}>· {g}</span>
                    ))}
                    <span className="flex items-center gap-1">
                        · <Star size={14} className="text-yellow-400" fill="currentColor" />
                        {current.vote_average ? current.vote_average.toFixed(1) : "N/A"}
                    </span>
                </div>
                <p className="mx-auto mt-3 line-clamp-2 max-w-xl text-sm text-neutral-400 sm:text-base">{current.overview}</p>

                <div className="mt-6 flex items-center justify-center gap-2 sm:gap-3">
                    <button
                        onClick={() => navigate(`/watch/${type}/${current.id}`)}
                        className="flex items-center gap-2 whitespace-nowrap rounded-full bg-brand-red px-6 py-3 font-semibold text-neutral-950 transition hover:bg-red-700 sm:px-8"
                    >
                        <Play size={18} fill="currentColor" /> Watch now
                    </button>
                    <button
                        onClick={() => openMedia(current.id, type)}
                        className="flex items-center gap-2 whitespace-nowrap rounded-full border border-white/20 bg-white/5 px-5 py-3 font-semibold text-white backdrop-blur transition hover:border-[#E2A93B] hover:bg-white/10"
                    >
                        <Info size={18} /> More info
                    </button>
                    <FavoriteButton item={current} type={type} variant="icon" />
                </div>

                {/* Progress dots */}
                <div className="mt-8 flex justify-center gap-2">
                    {featured.map((item, i) => (
                        <button
                            key={item.id}
                            aria-label={`Show ${item.title || item.name}`}
                            onClick={() => setIndex(i)}
                            className={`h-1 rounded-full transition-all ${i === index ? "w-8 bg-brand-red" : "w-3 bg-white/25 hover:bg-white/50"}`}
                        />
                    ))}
                </div>
            </div>
        </section>
    );
}

export default SpotlightStage;
