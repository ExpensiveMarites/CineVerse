import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Info, Play, Plus, Star } from "lucide-react";
import { getImageUrl } from "../../services/Api";
import { useMovies } from "../../context/MoviesContext";

const SLIDE_MS = 8000;

// Big backdrop hero with an "Up next" list beside it (desktop) and dots (phone).
function CinematicHero({ items = [], type = "movie", label = "Featured" }) {
    const { loading, addToFavorites, openMedia, genres, tvGenres } = useMovies();
    const navigate = useNavigate();
    const [index, setIndex] = useState(0);
    const [paused, setPaused] = useState(false);

    const featured = items.slice(0, 5);
    const genreList = type === "movie" ? genres : tvGenres;

    useEffect(() => {
        if (paused || featured.length < 2) return;
        const timer = setInterval(() => setIndex((i) => (i + 1) % featured.length), SLIDE_MS);
        return () => clearInterval(timer);
    }, [paused, featured.length, index]);

    if (loading || featured.length === 0) {
        return <div className="h-[70vh] w-full animate-pulse bg-neutral-900 sm:h-[85vh]" />;
    }

    const current = featured[index] || featured[0];
    const title = current.title || current.name;
    const date = current.release_date || current.first_air_date || "";
    const genreNames = (current.genre_ids || [])
        .map((id) => genreList.find((g) => g.id === id)?.name)
        .filter(Boolean)
        .slice(0, 2);

    return (
        <section
            className="relative h-[78vh] min-h-[520px] w-full overflow-hidden bg-black sm:h-[88vh] lg:max-h-[860px]"
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
        >
            {featured.map((item, i) => (
                <img
                    key={item.id}
                    src={getImageUrl(item.backdrop_path, "original")}
                    alt=""
                    aria-hidden="true"
                    className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-1000 ${i === index ? "opacity-100" : "opacity-0"}`}
                />
            ))}
            <div className="absolute inset-0 bg-gradient-to-t from-neutral-950 via-black/50 to-black/30" />
            <div className="absolute inset-0 bg-gradient-to-r from-black/90 via-black/40 to-transparent" />

            <div className="relative z-10 mx-auto flex h-full max-w-screen-2xl items-end gap-8 px-4 pb-16 sm:px-8 sm:pb-20 lg:items-center lg:pb-0">
                {/* MAIN INFO */}
                <div key={current.id} className="min-w-0 max-w-2xl flex-1 animate-[fadeUp_.6s_ease]">
                    <div className="mb-3 flex flex-wrap items-center gap-2 text-xs sm:text-sm">
                        <span className="rounded-sm bg-brand-red px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-white sm:text-xs">
                            {label}
                        </span>
                        <span className="flex items-center gap-1 text-yellow-400">
                            <Star size={14} fill="currentColor" />
                            <span className="text-white">{current.vote_average ? current.vote_average.toFixed(1) : "N/A"}</span>
                        </span>
                        {date && <span className="text-neutral-300">{date.slice(0, 4)}</span>}
                        {genreNames.map((name) => (
                            <span key={name} className="rounded-full border border-white/20 px-2 py-0.5 text-neutral-200">
                                {name}
                            </span>
                        ))}
                    </div>

                    <h1 className="text-3xl font-bold leading-tight text-white sm:text-5xl lg:text-6xl">{title}</h1>
                    <p className="mt-3 line-clamp-3 max-w-xl text-sm text-neutral-300 sm:mt-4 sm:text-base lg:text-lg">
                        {current.overview}
                    </p>

                    <div className="mt-6 flex gap-2 sm:gap-3">
                        <button
                            onClick={() => navigate(`/watch/${type}/${current.id}`)}
                            className="flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-brand-red px-4 py-3 font-semibold text-white transition hover:bg-red-700 sm:flex-none sm:px-7"
                        >
                            <Play size={18} fill="currentColor" /> Watch now
                        </button>
                        <button
                            onClick={() => openMedia(current.id, type)}
                            className="flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-white/15 px-4 py-3 sm:flex-none sm:px-5 font-semibold text-white backdrop-blur transition hover:bg-white/25"
                        >
                            <Info size={18} /> More info
                        </button>
                        <button
                            onClick={() => addToFavorites(current, type)}
                            aria-label="Add to watchlist"
                            title="Add to watchlist"
                            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-white/30 text-white transition hover:border-white hover:bg-white/10"
                        >
                            <Plus size={20} />
                        </button>
                    </div>
                </div>

                {/* UP NEXT (desktop) */}
                <aside className="hidden w-72 shrink-0 lg:block xl:w-80">
                    <p className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-neutral-400">Up next</p>
                    <div className="space-y-3">
                        {featured.map((item, i) => (
                            <button
                                key={item.id}
                                onClick={() => setIndex(i)}
                                className={`group relative flex w-full items-center gap-3 overflow-hidden rounded-xl border p-2 text-left transition ${
                                    i === index ? "border-brand-red bg-black/60" : "border-white/10 bg-black/40 hover:bg-black/60"
                                }`}
                            >
                                <img
                                    src={getImageUrl(item.backdrop_path, "w300")}
                                    alt=""
                                    className="h-14 w-24 shrink-0 rounded-lg object-cover"
                                />
                                <div className="min-w-0">
                                    <p className="truncate text-sm font-semibold text-white">{item.title || item.name}</p>
                                    <p className="text-xs text-neutral-400">
                                        {(item.release_date || item.first_air_date || "").slice(0, 4)} · ★ {item.vote_average?.toFixed(1)}
                                    </p>
                                </div>
                                {i === index && !paused && (
                                    <span
                                        key={index}
                                        className="absolute bottom-0 left-0 h-0.5 bg-brand-red"
                                        style={{ animation: `heroProgress ${SLIDE_MS}ms linear forwards` }}
                                    />
                                )}
                            </button>
                        ))}
                    </div>
                </aside>
            </div>

            {/* DOTS (phone / tablet) */}
            <div className="absolute bottom-6 left-0 right-0 z-10 flex justify-center gap-2 lg:hidden">
                {featured.map((item, i) => (
                    <button
                        key={item.id}
                        aria-label={`Show ${item.title || item.name}`}
                        onClick={() => setIndex(i)}
                        className={`h-1.5 rounded-full transition-all ${i === index ? "w-8 bg-brand-red" : "w-4 bg-white/40"}`}
                    />
                ))}
            </div>
        </section>
    );
}

export default CinematicHero;
