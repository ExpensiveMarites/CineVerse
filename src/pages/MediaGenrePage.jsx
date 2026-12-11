import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { SlidersHorizontal } from "lucide-react";
import { useMovies } from "../context/MoviesContext";
import { fetchDiscover } from "../services/Api";
import { PosterCard } from "../components/HomeComponents/PosterRow";
import { TypeSwitch } from "./GenresPage";

const SORTS = [
    { id: "popular", label: "Popular" },
    { id: "top", label: "Top rated" },
    { id: "newest", label: "Newest" },
];
const RATINGS = [0, 6, 7, 8];
const THIS_YEAR = new Date().getFullYear();
const YEARS = Array.from({ length: THIS_YEAR - 1969 }, (_, i) => THIS_YEAR - i);

const selectClass =
    "rounded-full border border-white/10 bg-neutral-900 px-3 py-2 text-sm text-white outline-none transition hover:border-white/30 focus:border-brand-red";

// One genre: server-side sort + filters, loads more as you scroll.
// Filters live in the URL (?sort=top&year=2020&rating=7) so they survive refresh and can be shared.
function MediaGenrePage({ mediaType }) {
    const { genres, tvGenres } = useMovies();
    const { genreId } = useParams();
    const navigate = useNavigate();
    const [params, setParams] = useSearchParams();

    const sort = SORTS.some((s) => s.id === params.get("sort")) ? params.get("sort") : "popular";
    const year = Number(params.get("year")) || "";
    const minRating = Number(params.get("rating")) || 0;

    const genreList = mediaType === "movie" ? genres : tvGenres;
    const genre = genreList.find((g) => String(g.id) === genreId);

    const [items, setItems] = useState([]);
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [total, setTotal] = useState(0);
    const [loading, setLoading] = useState(true);
    const sentinelRef = useRef(null);
    const requestRef = useRef(0);

    const filterKey = `${mediaType}-${genreId}-${sort}-${year}-${minRating}`;

    // First page whenever the genre or a filter changes.
    useEffect(() => {
        const request = ++requestRef.current;
        setLoading(true);
        setItems([]);
        setPage(1);
        window.scrollTo({ top: 0, behavior: "instant" });
        fetchDiscover(mediaType, { genreId, page: 1, sort, year, minRating }).then((data) => {
            if (request !== requestRef.current) return;
            setItems(data.results);
            setTotalPages(Math.min(data.totalPages, 500));
            setTotal(data.totalResults);
            setLoading(false);
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [filterKey]);

    const hasMore = page < totalPages;

    // Infinite scroll.
    useEffect(() => {
        const el = sentinelRef.current;
        if (!el || loading || !hasMore) return;
        const observer = new IntersectionObserver(
            async (entries) => {
                if (!entries[0].isIntersecting) return;
                observer.disconnect();
                const request = requestRef.current;
                setLoading(true);
                const next = page + 1;
                const data = await fetchDiscover(mediaType, { genreId, page: next, sort, year, minRating });
                if (request !== requestRef.current) return;
                setItems((prev) => {
                    const seen = new Set(prev.map((m) => m.id));
                    return [...prev, ...data.results.filter((m) => !seen.has(m.id))];
                });
                setPage(next);
                setLoading(false);
            },
            { rootMargin: "800px" }
        );
        observer.observe(el);
        return () => observer.disconnect();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [filterKey, page, loading, hasMore]);

    const update = (key, value) => {
        const next = new URLSearchParams(params);
        if (!value || value === "popular") next.delete(key);
        else next.set(key, String(value));
        setParams(next, { replace: true });
    };

    const filtersActive = sort !== "popular" || year || minRating;

    return (
        <div className="min-h-screen bg-neutral-950 pb-16 pt-24 text-white sm:pt-28">
            <div className="mx-auto max-w-screen-2xl px-4 sm:px-8">
                {/* HEADER */}
                <div className="flex flex-wrap items-end justify-between gap-4">
                    <div>
                        <Link to={`/genres?type=${mediaType}`} className="text-sm text-neutral-400 hover:text-white">
                            ← All genres
                        </Link>
                        <h1 className="mt-1 text-3xl font-bold sm:text-4xl">{genre?.name || "Genre"}</h1>
                        <p className="mt-1 text-sm text-neutral-400">
                            {total ? `${total >= 20000 ? "20,000+" : total.toLocaleString()} ${mediaType === "movie" ? "movies" : "TV shows"}` : " "}
                        </p>
                    </div>
                    <TypeSwitch
                        value={mediaType}
                        onChange={(t) => {
                            if (t === mediaType) return;
                            // Same genre name may exist on the other side (e.g. Drama); else go to the list.
                            const other = (t === "movie" ? genres : tvGenres).find((g) => g.name === genre?.name);
                            navigate(other ? `/genre/${t}/${other.id}` : `/genres?type=${t}`);
                        }}
                    />
                </div>

                {/* GENRE PILLS */}
                <div className="scrollbar-hide -mx-4 mt-5 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0">
                    {genreList.map((g) => (
                        <Link
                            key={g.id}
                            to={`/genre/${mediaType}/${g.id}${params.toString() ? `?${params}` : ""}`}
                            className={`shrink-0 rounded-full border px-3 py-1.5 text-sm transition ${
                                String(g.id) === genreId
                                    ? "border-brand-red bg-brand-red text-white"
                                    : "border-white/10 bg-white/5 text-neutral-300 hover:border-white/30 hover:text-white"
                            }`}
                        >
                            {g.name}
                        </Link>
                    ))}
                </div>

                {/* FILTER BAR */}
                <div className="sticky top-[60px] z-30 -mx-4 mt-4 flex flex-wrap items-center gap-2 border-y border-white/5 bg-neutral-950/90 px-4 py-3 backdrop-blur sm:top-[68px] sm:mx-0 sm:rounded-2xl sm:border sm:px-4">
                    <SlidersHorizontal size={16} className="text-neutral-400" />
                    <div className="flex rounded-full border border-white/10 bg-white/5 p-0.5">
                        {SORTS.map((s) => (
                            <button
                                key={s.id}
                                onClick={() => update("sort", s.id)}
                                className={`rounded-full px-3 py-1.5 text-sm transition ${sort === s.id ? "bg-white text-black" : "text-neutral-300 hover:text-white"}`}
                            >
                                {s.label}
                            </button>
                        ))}
                    </div>
                    <select value={year} onChange={(e) => update("year", e.target.value)} className={selectClass} aria-label="Year">
                        <option value="">Any year</option>
                        {YEARS.map((y) => (
                            <option key={y} value={y}>
                                {y}
                            </option>
                        ))}
                    </select>
                    <select value={minRating} onChange={(e) => update("rating", Number(e.target.value))} className={selectClass} aria-label="Minimum rating">
                        {RATINGS.map((r) => (
                            <option key={r} value={r}>
                                {r ? `★ ${r}+` : "Any rating"}
                            </option>
                        ))}
                    </select>
                    {filtersActive ? (
                        <button onClick={() => setParams({}, { replace: true })} className="ml-auto text-sm text-neutral-400 hover:text-white">
                            Reset
                        </button>
                    ) : null}
                </div>

                {/* GRID */}
                <div className="mt-6 grid grid-cols-3 gap-3 sm:grid-cols-4 sm:gap-4 md:grid-cols-5 lg:grid-cols-6 2xl:grid-cols-8">
                    {items.map((item) => (
                        <PosterCard key={item.id} item={item} type={mediaType} />
                    ))}
                    {loading &&
                        Array.from({ length: items.length ? 6 : 18 }).map((_, i) => (
                            <div key={`s${i}`}>
                                <div className="aspect-[2/3] animate-pulse rounded-xl bg-white/5" />
                                <div className="mt-2 h-3 w-3/4 animate-pulse rounded bg-white/5" />
                            </div>
                        ))}
                </div>

                {!loading && items.length === 0 && (
                    <div className="py-20 text-center">
                        <p className="text-lg font-semibold">Nothing matches these filters</p>
                        <button onClick={() => setParams({}, { replace: true })} className="mt-4 rounded-full bg-brand-red px-5 py-2 text-sm hover:bg-red-700">
                            Reset filters
                        </button>
                    </div>
                )}

                <div ref={sentinelRef} className="h-px" />
                {!hasMore && items.length > 0 && <p className="mt-10 text-center text-sm text-neutral-500">That's everything.</p>}
            </div>
        </div>
    );
}

export default MediaGenrePage;
