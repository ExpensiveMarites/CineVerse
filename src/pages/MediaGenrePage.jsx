import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { SlidersHorizontal, Sparkles } from "lucide-react";
import { useMovies } from "../context/MoviesContext";
import { fetchDiscover } from "../services/Api";
import { PosterCard } from "../components/HomeComponents/PosterRow";
import { TypeSwitch } from "./GenresPage";

const SORTS = [
    { id: "popular", label: "Popular" },
    { id: "newest", label: "Newest" },
    { id: "top", label: "Top rated" },
];
const RATINGS = [0, 5, 6, 7, 8];
const THIS_YEAR = new Date().getFullYear();
const YEARS = Array.from({ length: THIS_YEAR - 1969 }, (_, i) => THIS_YEAR - i);

const iso = (d) => d.toISOString().slice(0, 10);
const daysAgo = (n) => iso(new Date(Date.now() - n * 864e5));

// "Released" choices: quick windows for new titles, then decades, then single years.
const WHEN_PRESETS = [
    { id: "30d", label: "Last 30 days", range: () => [daysAgo(30), ""] },
    { id: "3m", label: "Last 3 months", range: () => [daysAgo(91), ""] },
    { id: "6m", label: "Last 6 months", range: () => [daysAgo(182), ""] },
    { id: "thisyear", label: `This year (${THIS_YEAR})`, range: () => [`${THIS_YEAR}-01-01`, ""] },
    { id: "2y", label: "Last 2 years", range: () => [daysAgo(730), ""] },
];
const DECADES = [2020, 2010, 2000, 1990, 1980];
function whenRange(when) {
    if (!when) return ["", "", ""];
    const preset = WHEN_PRESETS.find((p) => p.id === when);
    if (preset) return [...preset.range(), ""];
    const decade = /^(\d{4})s$/.exec(when);
    if (decade) return [`${decade[1]}-01-01`, `${Number(decade[1]) + 9}-12-31`, ""];
    if (when === "older") return ["", "1979-12-31", ""];
    if (/^\d{4}$/.test(when)) return ["", "", when];
    return ["", "", ""];
}

const LANGUAGES = [
    { id: "", label: "Any language" },
    { id: "en", label: "English" },
    { id: "ko", label: "Korean" },
    { id: "ja", label: "Japanese" },
    { id: "zh", label: "Chinese" },
    { id: "tl", label: "Filipino" },
    { id: "hi", label: "Hindi" },
    { id: "es", label: "Spanish" },
    { id: "fr", label: "French" },
    { id: "th", label: "Thai" },
    { id: "id", label: "Indonesian" },
    { id: "tr", label: "Turkish" },
];

const LENGTHS = [
    { id: "", label: "Any length", min: 0, max: 0 },
    { id: "short", label: "Under 90 min", min: 0, max: 89 },
    { id: "medium", label: "90 min – 2 h", min: 90, max: 120 },
    { id: "long", label: "Over 2 h", min: 121, max: 0 },
];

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
    // old links used ?year=2020; treat that as the same "when" value
    const when = params.get("when") || params.get("year") || "";
    const [from, to, year] = whenRange(when);
    const minRating = Number(params.get("rating")) || 0;
    const language = LANGUAGES.some((l) => l.id === params.get("lang")) ? params.get("lang") : "";
    const length = LENGTHS.find((l) => l.id === params.get("length") && mediaType === "movie") || LENGTHS[0];
    const query = { genreId, sort, year, from, to, minRating, language, minRuntime: length.min, maxRuntime: length.max };

    const genreList = mediaType === "movie" ? genres : tvGenres;
    const genre = genreList.find((g) => String(g.id) === genreId);

    const [items, setItems] = useState([]);
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [total, setTotal] = useState(0);
    const [loading, setLoading] = useState(true);
    const sentinelRef = useRef(null);
    const requestRef = useRef(0);

    const filterKey = `${mediaType}-${genreId}-${sort}-${when}-${minRating}-${language}-${length.id}`;

    // First page whenever the genre or a filter changes.
    useEffect(() => {
        const request = ++requestRef.current;
        setLoading(true);
        setItems([]);
        setPage(1);
        window.scrollTo({ top: 0, behavior: "instant" });
        fetchDiscover(mediaType, { ...query, page: 1 }).then((data) => {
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
                const data = await fetchDiscover(mediaType, { ...query, page: next });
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
        if (key === "when") next.delete("year");
        if (!value || value === "popular") next.delete(key);
        else next.set(key, String(value));
        setParams(next, { replace: true });
    };

    const filtersActive = sort !== "popular" || when || minRating || language || length.id;

    // One tap: everything released in the last 3 months, newest first.
    const showNewReleases = () => {
        const next = new URLSearchParams(params);
        next.delete("year");
        next.set("when", "3m");
        next.set("sort", "newest");
        setParams(next, { replace: true });
    };
    const newReleasesOn = when === "3m" && sort === "newest";

    return (
        <div className="min-h-screen bg-transparent pb-16 pt-24 text-white sm:pt-28">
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
                                    ? "border-brand-red bg-brand-red text-neutral-950"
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
                    <button
                        onClick={showNewReleases}
                        className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-medium transition ${
                            newReleasesOn
                                ? "border-brand-red bg-brand-red text-neutral-950"
                                : "border-brand-red/50 text-red-400 hover:border-brand-red hover:bg-brand-red/10"
                        }`}
                    >
                        <Sparkles size={14} /> New releases
                    </button>
                    <div className="flex rounded-full border border-white/10 bg-white/5 p-0.5">
                        {SORTS.map((s) => (
                            <button
                                key={s.id}
                                onClick={() => update("sort", s.id)}
                                className={`rounded-full px-3 py-1.5 text-sm transition ${sort === s.id ? "bg-brand-red text-neutral-950" : "text-neutral-300 hover:text-white"}`}
                            >
                                {s.label}
                            </button>
                        ))}
                    </div>
                    <select value={when} onChange={(e) => update("when", e.target.value)} className={selectClass} aria-label="Released">
                        <option value="">Any time</option>
                        <optgroup label="New">
                            {WHEN_PRESETS.map((p) => (
                                <option key={p.id} value={p.id}>
                                    {p.label}
                                </option>
                            ))}
                        </optgroup>
                        <optgroup label="Decade">
                            {DECADES.map((d) => (
                                <option key={d} value={`${d}s`}>
                                    {d}s
                                </option>
                            ))}
                            <option value="older">Before 1980</option>
                        </optgroup>
                        <optgroup label="Year">
                            {YEARS.map((y) => (
                                <option key={y} value={y}>
                                    {y}
                                </option>
                            ))}
                        </optgroup>
                    </select>
                    <select value={minRating} onChange={(e) => update("rating", Number(e.target.value))} className={selectClass} aria-label="Minimum rating">
                        {RATINGS.map((r) => (
                            <option key={r} value={r}>
                                {r ? `★ ${r}+` : "Any rating"}
                            </option>
                        ))}
                    </select>
                    <select value={language} onChange={(e) => update("lang", e.target.value)} className={selectClass} aria-label="Language">
                        {LANGUAGES.map((l) => (
                            <option key={l.id} value={l.id}>
                                {l.label}
                            </option>
                        ))}
                    </select>
                    {mediaType === "movie" && (
                        <select value={length.id} onChange={(e) => update("length", e.target.value)} className={selectClass} aria-label="Length">
                            {LENGTHS.map((l) => (
                                <option key={l.id} value={l.id}>
                                    {l.label}
                                </option>
                            ))}
                        </select>
                    )}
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
