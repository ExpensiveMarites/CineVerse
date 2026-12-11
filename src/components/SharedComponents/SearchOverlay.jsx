import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Clock, Film, Search, Star, TrendingUp, Tv, X } from "lucide-react";
import { fetchSearchMulti, getImageUrl } from "../../services/Api";
import { useMovies } from "../../context/MoviesContext";

const RECENT_KEY = "cineverse:recent-searches";
const TABS = [
    { id: "all", label: "All" },
    { id: "movie", label: "Movies" },
    { id: "tv", label: "TV shows" },
];

const readRecent = () => {
    try {
        const list = JSON.parse(localStorage.getItem(RECENT_KEY) || "[]");
        return Array.isArray(list) ? list : [];
    } catch {
        return [];
    }
};

const saveRecent = (query) => {
    const q = query.trim();
    if (!q) return;
    const next = [q, ...readRecent().filter((r) => r.toLowerCase() !== q.toLowerCase())].slice(0, 8);
    try {
        localStorage.setItem(RECENT_KEY, JSON.stringify(next));
    } catch {
        // ignore
    }
};

function SearchOverlay({ open, onClose }) {
    const { openMedia, trendingMovies, trendingTV } = useMovies();
    const [query, setQuery] = useState("");
    const [results, setResults] = useState([]);
    const [searching, setSearching] = useState(false);
    const [tab, setTab] = useState("all");
    const [active, setActive] = useState(0);
    const [recent, setRecent] = useState(readRecent);
    const gridRef = useRef(null);

    // Reset when opened.
    useEffect(() => {
        if (!open) return;
        setRecent(readRecent());
        setActive(0);
        const previous = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        return () => {
            document.body.style.overflow = previous;
        };
    }, [open]);

    // Debounced search: movies + TV in one request, two pages for more results.
    useEffect(() => {
        const q = query.trim();
        if (q.length < 2) {
            setResults([]);
            setSearching(false);
            return;
        }
        setSearching(true);
        let cancelled = false;
        const timer = setTimeout(async () => {
            const [p1, p2] = await Promise.all([fetchSearchMulti(q, 1), fetchSearchMulti(q, 2)]);
            if (cancelled) return;
            const seen = new Set();
            const merged = [...p1, ...p2].filter((item) => {
                const key = `${item.media_type}-${item.id}`;
                if (seen.has(key)) return false;
                seen.add(key);
                return true;
            });
            // Keep TMDB's relevance order, but move titles without a poster
            // (usually obscure entries) to the end.
            merged.sort((a, b) => (b.poster_path ? 1 : 0) - (a.poster_path ? 1 : 0));
            setResults(merged);
            setSearching(false);
            setActive(0);
        }, 350);
        return () => {
            cancelled = true;
            clearTimeout(timer);
        };
    }, [query]);

    const counts = useMemo(
        () => ({
            all: results.length,
            movie: results.filter((r) => r.media_type === "movie").length,
            tv: results.filter((r) => r.media_type === "tv").length,
        }),
        [results]
    );
    const visible = tab === "all" ? results : results.filter((r) => r.media_type === tab);

    const trending = useMemo(
        () =>
            [
                ...(trendingMovies || []).slice(0, 5).map((m) => ({ ...m, media_type: "movie" })),
                ...(trendingTV || []).slice(0, 5).map((t) => ({ ...t, media_type: "tv" })),
            ].sort((a, b) => (b.popularity || 0) - (a.popularity || 0)),
        [trendingMovies, trendingTV]
    );

    const choose = (item) => {
        saveRecent(query || item.title || item.name);
        openMedia(item.id, item.media_type);
        setQuery("");
        onClose();
    };

    const columns = () => {
        const grid = gridRef.current;
        if (!grid) return 1;
        return getComputedStyle(grid).gridTemplateColumns.split(" ").length || 1;
    };

    const onKeyDown = (e) => {
        if (e.key === "Escape") {
            onClose();
            return;
        }
        if (!visible.length) return;
        const cols = columns();
        const moves = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: cols, ArrowUp: -cols };
        if (e.key in moves) {
            // Left/right only move the selection when the caret is at the end of the text,
            // so you can still edit the query with the arrow keys.
            const sideways = e.key === "ArrowLeft" || e.key === "ArrowRight";
            if (sideways && e.target.selectionStart !== e.target.value.length) return;
            e.preventDefault();
            setActive((i) => Math.min(visible.length - 1, Math.max(0, i + moves[e.key])));
        } else if (e.key === "Enter") {
            e.preventDefault();
            const item = visible[active];
            if (item) choose(item);
        } else if (e.key === "Tab" && !e.shiftKey && results.length) {
            e.preventDefault();
            const order = TABS.map((t) => t.id);
            setTab(order[(order.indexOf(tab) + 1) % order.length]);
            setActive(0);
        }
    };

    useEffect(() => {
        gridRef.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" });
    }, [active]);

    const q = query.trim();

    return (
        <AnimatePresence>
            {open && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="fixed inset-0 z-[999] flex items-start justify-center bg-black/85 px-3 pt-4 backdrop-blur-md sm:px-6 sm:pt-20"
                    onMouseDown={onClose}
                >
                    <motion.div
                        initial={{ y: -12, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        exit={{ y: -12, opacity: 0 }}
                        onMouseDown={(e) => e.stopPropagation()}
                        className="flex max-h-[calc(100dvh-2rem)] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-white/10 bg-neutral-950 shadow-2xl sm:max-h-[calc(100dvh-8rem)]"
                        role="dialog"
                        aria-label="Search"
                    >
                        {/* INPUT */}
                        <div className="flex items-center gap-3 border-b border-white/10 px-4 py-3 focus-within:border-brand-red sm:px-5 sm:py-4">
                            <Search className="shrink-0 text-neutral-400" size={20} />
                            <input
                                type="text"
                                value={query}
                                onChange={(e) => setQuery(e.target.value)}
                                onKeyDown={onKeyDown}
                                placeholder="Search movies and TV shows"
                                className="w-full bg-transparent text-base text-white outline-none placeholder:text-neutral-500 sm:text-lg"
                                autoFocus
                                aria-label="Search movies and TV shows"
                            />
                            {query && (
                                <button onClick={() => setQuery("")} className="text-xs text-neutral-400 hover:text-white">
                                    Clear
                                </button>
                            )}
                            <button onClick={onClose} aria-label="Close search" className="rounded-md border border-white/10 px-2 py-1 text-xs text-neutral-400 hover:text-white">
                                <span className="hidden sm:inline">Esc</span>
                                <X size={16} className="sm:hidden" />
                            </button>
                        </div>

                        {/* TABS */}
                        {q.length >= 2 && (
                            <div className="flex gap-2 border-b border-white/10 px-4 py-2 sm:px-5">
                                {TABS.map((t) => (
                                    <button
                                        key={t.id}
                                        onClick={() => {
                                            setTab(t.id);
                                            setActive(0);
                                        }}
                                        className={`rounded-full px-3 py-1.5 text-sm transition ${
                                            tab === t.id ? "bg-brand-red text-neutral-950" : "bg-white/5 text-neutral-300 hover:bg-white/10"
                                        }`}
                                    >
                                        {t.label} <span className="opacity-70">{counts[t.id]}</span>
                                    </button>
                                ))}
                            </div>
                        )}

                        <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-5">
                            {/* EMPTY BOX: recent + trending */}
                            {q.length < 2 && (
                                <div className="space-y-6">
                                    {recent.length > 0 && (
                                        <div>
                                            <div className="mb-2 flex items-center justify-between">
                                                <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-neutral-400">
                                                    <Clock size={14} /> Recent searches
                                                </p>
                                                <button
                                                    onClick={() => {
                                                        localStorage.removeItem(RECENT_KEY);
                                                        setRecent([]);
                                                    }}
                                                    className="text-xs text-neutral-500 hover:text-white"
                                                >
                                                    Clear
                                                </button>
                                            </div>
                                            <div className="flex flex-wrap gap-2">
                                                {recent.map((r) => (
                                                    <button key={r} onClick={() => setQuery(r)} className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-sm text-neutral-200 hover:border-brand-red">
                                                        {r}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                    <div>
                                        <p className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-neutral-400">
                                            <TrendingUp size={14} /> Trending now
                                        </p>
                                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                                            {trending.slice(0, 8).map((item) => (
                                                <button key={`${item.media_type}-${item.id}`} onClick={() => choose(item)} className="flex items-center gap-3 rounded-xl p-2 text-left hover:bg-white/5">
                                                    <img src={getImageUrl(item.poster_path, "w92")} alt="" className="h-14 w-10 shrink-0 rounded object-cover" />
                                                    <div className="min-w-0">
                                                        <p className="truncate text-sm font-medium text-white">{item.title || item.name}</p>
                                                        <p className="text-xs text-neutral-500">
                                                            {item.media_type === "tv" ? "TV show" : "Movie"} · {(item.release_date || item.first_air_date || "").slice(0, 4)}
                                                        </p>
                                                    </div>
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* LOADING */}
                            {q.length >= 2 && searching && results.length === 0 && (
                                <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
                                    {Array.from({ length: 10 }).map((_, i) => (
                                        <div key={i} className="aspect-[2/3] animate-pulse rounded-xl bg-white/5" />
                                    ))}
                                </div>
                            )}

                            {/* NO RESULTS */}
                            {q.length >= 2 && !searching && visible.length === 0 && (
                                <div className="py-12 text-center">
                                    <p className="text-lg font-semibold text-white">No results for “{q}”</p>
                                    <p className="mt-1 text-sm text-neutral-400">Check the spelling or try a shorter title.</p>
                                </div>
                            )}

                            {/* RESULTS */}
                            {q.length >= 2 && visible.length > 0 && (
                                <div ref={gridRef} className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-5">
                                    {visible.map((item, i) => (
                                        <button
                                            key={`${item.media_type}-${item.id}`}
                                            data-index={i}
                                            onClick={() => choose(item)}
                                            onMouseEnter={() => setActive(i)}
                                            className="group text-left"
                                        >
                                            <div className={`relative overflow-hidden rounded-xl border transition ${i === active ? "border-brand-red" : "border-white/10"}`}>
                                                {item.poster_path ? (
                                                    <img src={getImageUrl(item.poster_path, "w342")} alt={item.title || item.name} loading="lazy" className="aspect-[2/3] w-full object-cover" />
                                                ) : (
                                                    <div className="flex aspect-[2/3] w-full items-center justify-center bg-neutral-900 text-neutral-600">
                                                        {item.media_type === "tv" ? <Tv size={28} /> : <Film size={28} />}
                                                    </div>
                                                )}
                                                <span className={`absolute left-1.5 top-1.5 rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase ${item.media_type === "tv" ? "bg-yellow-400 text-black" : "bg-brand-red text-neutral-950"}`}>
                                                    {item.media_type === "tv" ? "TV" : "Movie"}
                                                </span>
                                            </div>
                                            <p className="mt-2 truncate text-sm font-medium text-white">{item.title || item.name}</p>
                                            <p className="flex items-center gap-1 text-xs text-neutral-500">
                                                {(item.release_date || item.first_air_date || "").slice(0, 4) || "—"}
                                                {item.vote_average > 0 && (
                                                    <>
                                                        <span>·</span>
                                                        <Star size={11} className="text-yellow-400" fill="currentColor" />
                                                        {item.vote_average.toFixed(1)}
                                                    </>
                                                )}
                                            </p>
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>

                        <div className="hidden items-center gap-4 border-t border-white/10 px-5 py-2 text-xs text-neutral-500 sm:flex">
                            <span>↑ ↓ ← → move</span>
                            <span>Enter open</span>
                            <span>Tab switch filter</span>
                            <span>Esc close</span>
                        </div>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    );
}

export default SearchOverlay;
