import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Heart, Play, Search, Star, X } from "lucide-react";
import { useMovies } from "../context/MoviesContext";
import { getImageUrl } from "../services/Api";
import ContinueWatching from "../components/HomeComponents/ContinueWatching";
import { PosterCard } from "../components/HomeComponents/PosterRow";

const TABS = [
    { id: "all", label: "All" },
    { id: "movie", label: "Movies" },
    { id: "tv", label: "TV shows" },
];
const SORTS = [
    { id: "recent", label: "Recently added" },
    { id: "title", label: "Title A–Z" },
    { id: "rating", label: "Highest rated" },
    { id: "year", label: "Newest release" },
];

const year = (item) => (item.release_date || item.first_air_date || "").slice(0, 4);

function FavoriteCard({ item, onRemove }) {
    const { openMedia } = useMovies();
    const navigate = useNavigate();
    const title = item.title || item.name;

    return (
        <div className="group relative">
            <button
                onClick={() => openMedia(item.id, item.mediaType)}
                className="block w-full overflow-hidden rounded-xl border border-white/10 bg-neutral-900 text-left transition hover:border-brand-red"
            >
                <div className="relative">
                    {item.poster_path ? (
                        <img
                            src={getImageUrl(item.poster_path, "w342")}
                            alt={title}
                            loading="lazy"
                            className="aspect-[2/3] w-full object-cover transition duration-500 group-hover:scale-105"
                        />
                    ) : (
                        <div className="flex aspect-[2/3] items-center justify-center text-neutral-600">No image</div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-transparent to-transparent opacity-0 transition group-hover:opacity-100" />
                    <span
                        className={`absolute left-1.5 top-1.5 rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase ${
                            item.mediaType === "tv" ? "bg-yellow-400 text-black" : "bg-brand-red text-neutral-950"
                        }`}
                    >
                        {item.mediaType === "tv" ? "TV" : "Movie"}
                    </span>
                </div>
            </button>

            {/* Quick actions: always visible on phones, on hover on desktop */}
            <button
                onClick={() => onRemove(item)}
                aria-label={`Remove ${title} from Favorites`}
                title="Remove from Favorites"
                className="absolute right-1.5 top-1.5 flex h-8 w-8 items-center justify-center rounded-full bg-black/75 text-brand-red transition hover:bg-brand-red hover:text-neutral-950 sm:opacity-0 sm:group-hover:opacity-100"
            >
                <Heart size={16} fill="currentColor" />
            </button>
            <button
                onClick={() => navigate(`/watch/${item.mediaType}/${item.id}`)}
                aria-label={`Play ${title}`}
                className="absolute left-1/2 top-[38%] hidden h-12 w-12 -translate-x-1/2 items-center justify-center rounded-full bg-brand-red text-neutral-950 opacity-0 transition hover:bg-red-700 group-hover:opacity-100 sm:flex"
            >
                <Play size={20} fill="currentColor" />
            </button>

            <p className="mt-2 truncate text-sm font-medium text-white">{title}</p>
            <p className="flex items-center gap-1 text-xs text-neutral-500">
                {year(item) || "—"}
                {item.vote_average > 0 && (
                    <>
                        <span>·</span>
                        <Star size={11} className="text-yellow-400" fill="currentColor" />
                        {item.vote_average.toFixed(1)}
                    </>
                )}
            </p>
        </div>
    );
}

function FavoritesPage() {
    const { favorites, removeFromFavorites, addToFavorites, trendingMovies, trendingTV } = useMovies();
    const [tab, setTab] = useState("all");
    const [sort, setSort] = useState("recent");
    const [filter, setFilter] = useState("");
    const [lastRemoved, setLastRemoved] = useState(null);

    // Hide the Undo bar after a few seconds.
    useEffect(() => {
        if (!lastRemoved) return;
        const timer = setTimeout(() => setLastRemoved(null), 6000);
        return () => clearTimeout(timer);
    }, [lastRemoved]);

    const counts = {
        all: favorites.length,
        movie: favorites.filter((f) => f.mediaType === "movie").length,
        tv: favorites.filter((f) => f.mediaType === "tv").length,
    };

    const visible = useMemo(() => {
        const q = filter.trim().toLowerCase();
        // Favorites are stored oldest first, so reverse for "recently added".
        let list = [...favorites].reverse();
        if (tab !== "all") list = list.filter((f) => f.mediaType === tab);
        if (q) list = list.filter((f) => (f.title || f.name || "").toLowerCase().includes(q));
        if (sort === "title") list.sort((a, b) => (a.title || a.name || "").localeCompare(b.title || b.name || ""));
        if (sort === "rating") list.sort((a, b) => (b.vote_average || 0) - (a.vote_average || 0));
        if (sort === "year") list.sort((a, b) => year(b).localeCompare(year(a)));
        return list;
    }, [favorites, tab, sort, filter]);

    const remove = (item) => {
        removeFromFavorites(item.id, item.mediaType);
        setLastRemoved(item);
    };

    const suggestions = useMemo(
        () => [
            ...(trendingMovies || []).slice(0, 6).map((m) => ({ ...m, media_type: "movie" })),
            ...(trendingTV || []).slice(0, 6).map((t) => ({ ...t, media_type: "tv" })),
        ],
        [trendingMovies, trendingTV]
    );

    return (
        <div className="min-h-screen bg-transparent pb-20 pt-24 text-white sm:pt-28">
            <div className="mx-auto max-w-screen-2xl px-4 sm:px-8">
                {/* HEADER */}
                <div className="flex flex-wrap items-end justify-between gap-4">
                    <div>
                        <h1 className="flex items-center gap-3 text-3xl font-bold sm:text-4xl">
                            <Heart className="text-brand-red" size={30} fill="currentColor" />
                            Favorites
                        </h1>
                        <p className="mt-1 text-sm text-neutral-400">
                            {favorites.length
                                ? `${counts.movie} movie${counts.movie === 1 ? "" : "s"} · ${counts.tv} TV show${counts.tv === 1 ? "" : "s"}`
                                : "Save movies and shows to find them here"}
                        </p>
                    </div>
                </div>
            </div>

            {/* Continue watching sits here too, so all "your stuff" is in one place */}
            <ContinueWatching />

            <div className="mx-auto max-w-screen-2xl px-4 sm:px-8">
                {favorites.length === 0 ? (
                    /* EMPTY STATE */
                    <div className="mt-8">
                        <div className="rounded-2xl border border-dashed border-white/15 px-6 py-12 text-center">
                            <Heart size={48} className="mx-auto text-neutral-700" />
                            <h2 className="mt-4 text-xl font-bold">Start your Favorites</h2>
                            <p className="mx-auto mt-2 max-w-md text-sm text-neutral-400">
                                Tap the heart on any movie or show to save it here.
                            </p>
                            <div className="mt-5 flex flex-wrap justify-center gap-3">
                                <Link to="/" className="rounded-lg bg-brand-red px-5 py-2.5 text-sm font-semibold hover:bg-red-700">
                                    Browse movies
                                </Link>
                                <Link to="/tv-show" className="rounded-lg bg-white/10 px-5 py-2.5 text-sm font-semibold hover:bg-white/15">
                                    Browse TV shows
                                </Link>
                            </div>
                        </div>
                        {suggestions.length > 0 && (
                            <>
                                <h2 className="mb-4 mt-10 text-lg font-semibold">Trending now</h2>
                                <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 sm:gap-4 md:grid-cols-6">
                                    {suggestions.map((item) => (
                                        <PosterCard key={`${item.media_type}-${item.id}`} item={item} />
                                    ))}
                                </div>
                            </>
                        )}
                    </div>
                ) : (
                    <>
                        {/* TOOLBAR */}
                        <div className="sticky top-[60px] z-30 -mx-4 mt-8 flex flex-wrap items-center gap-2 border-y border-white/5 bg-neutral-950/90 px-4 py-3 backdrop-blur sm:top-[68px] sm:mx-0 sm:rounded-2xl sm:border sm:px-4">
                            <div className="flex rounded-full border border-white/10 bg-white/5 p-0.5">
                                {TABS.map((t) => (
                                    <button
                                        key={t.id}
                                        onClick={() => setTab(t.id)}
                                        className={`rounded-full px-3 py-1.5 text-sm transition ${
                                            tab === t.id ? "bg-brand-red text-neutral-950" : "text-neutral-300 hover:text-neutral-950"
                                        }`}
                                    >
                                        {t.label} <span className="opacity-70">{counts[t.id]}</span>
                                    </button>
                                ))}
                            </div>
                            <select
                                value={sort}
                                onChange={(e) => setSort(e.target.value)}
                                aria-label="Sort favorites"
                                className="rounded-full border border-white/10 bg-neutral-900 px-3 py-2 text-sm text-white outline-none hover:border-white/30 focus:border-brand-red"
                            >
                                {SORTS.map((s) => (
                                    <option key={s.id} value={s.id}>
                                        {s.label}
                                    </option>
                                ))}
                            </select>
                            <label className="flex min-w-[160px] flex-1 items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-2 text-sm focus-within:border-brand-red sm:ml-auto sm:max-w-xs">
                                <Search size={15} className="text-neutral-400" />
                                <input
                                    value={filter}
                                    onChange={(e) => setFilter(e.target.value)}
                                    placeholder="Find in Favorites"
                                    className="w-full bg-transparent text-white outline-none placeholder:text-neutral-500"
                                />
                                {filter && (
                                    <button onClick={() => setFilter("")} aria-label="Clear">
                                        <X size={14} className="text-neutral-400" />
                                    </button>
                                )}
                            </label>
                        </div>

                        {/* GRID */}
                        {visible.length > 0 ? (
                            <div className="mt-6 grid grid-cols-3 gap-3 sm:grid-cols-4 sm:gap-4 md:grid-cols-5 lg:grid-cols-6 2xl:grid-cols-8">
                                {visible.map((item) => (
                                    <FavoriteCard key={`${item.mediaType}-${item.id}`} item={item} onRemove={remove} />
                                ))}
                            </div>
                        ) : (
                            <p className="py-16 text-center text-neutral-400">Nothing in Favorites matches “{filter}”.</p>
                        )}
                    </>
                )}
            </div>

            {/* UNDO */}
            {lastRemoved && (
                <div className="fixed bottom-6 left-1/2 z-50 flex -translate-x-1/2 items-center gap-4 rounded-full border border-white/10 bg-neutral-900 px-5 py-3 text-sm shadow-2xl">
                    <span className="max-w-[50vw] truncate">Removed {lastRemoved.title || lastRemoved.name}</span>
                    <button
                        onClick={() => {
                            addToFavorites(lastRemoved, lastRemoved.mediaType);
                            setLastRemoved(null);
                        }}
                        className="font-semibold text-brand-red hover:text-red-400"
                    >
                        Undo
                    </button>
                </div>
            )}
        </div>
    );
}

export default FavoritesPage;
