import { useEffect, useState } from "react";
import { Star } from "lucide-react";
import { fetchDiscover, fetchMovieRecommendations, fetchTVRecommendations, getImageUrl } from "../../services/Api";
import { useMovies } from "../../context/MoviesContext";

const MAX = 18;

// "More like this" grid for the info popup. Starts with TMDB's own
// recommendations, then tops up with popular titles from the same genres
// so there is always a full list, even for brand-new or obscure titles.
function MoreLikeThis({ media, type }) {
    const { openMedia } = useMovies();
    const [items, setItems] = useState(null);
    const [showAll, setShowAll] = useState(false);

    const id = media?.id;
    const genreIds = (media?.genres || []).map((g) => g.id);
    const genreKey = genreIds.join(",");

    useEffect(() => {
        if (!id) return;
        let cancelled = false;
        setItems(null);
        setShowAll(false);

        (async () => {
            const recs = type === "movie" ? await fetchMovieRecommendations(id) : await fetchTVRecommendations(id);
            let list = recs.filter((r) => r.poster_path && r.id !== id);

            if (list.length < MAX && genreKey) {
                // TMDB "|" = any of these genres; first two keep it relevant.
                const genres = genreKey.split(",").slice(0, 2).join("|");
                const extra = await fetchDiscover(type, { genreId: genres, sort: "popular", minRating: 6 });
                const seen = new Set([id, ...list.map((r) => r.id)]);
                list = [...list, ...extra.results.filter((r) => r.poster_path && !seen.has(r.id))];
            }
            if (!cancelled) setItems(list.slice(0, MAX));
        })();

        return () => {
            cancelled = true;
        };
    }, [id, type, genreKey]);

    if (items && items.length === 0) return null;

    const visible = showAll ? items : items?.slice(0, 12);

    return (
        <section className="border-t border-white/10 px-4 pb-8 pt-6 sm:px-6 md:px-10">
            <h3 className="font-display text-xl font-semibold tracking-wide text-white sm:text-2xl">More like this</h3>
            <div className="mb-4 mt-2 flex items-center gap-1.5" aria-hidden="true">
                <span className="h-px w-16 bg-gradient-to-r from-transparent to-[#E2A93B]" />
                <span className="h-1.5 w-1.5 rotate-45 bg-[#F2C35A]" />
                <span className="h-px w-8 bg-gradient-to-r from-[#E2A93B] to-transparent" />
            </div>

            <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-6">
                {!items &&
                    Array.from({ length: 6 }).map((_, i) => <div key={i} className="aspect-[2/3] animate-pulse rounded-lg bg-white/5" />)}
                {visible?.map((item) => (
                    <button
                        key={item.id}
                        onClick={() => {
                            openMedia(item.id, type);
                            document.querySelector("[data-media-modal]")?.scrollTo({ top: 0, behavior: "smooth" });
                        }}
                        className="group text-left"
                    >
                        <div className="relative overflow-hidden rounded-lg border border-white/10 transition group-hover:border-brand-red">
                            <img
                                src={getImageUrl(item.poster_path, "w342")}
                                alt={item.title || item.name}
                                loading="lazy"
                                className="aspect-[2/3] w-full object-cover transition duration-300 group-hover:scale-105"
                            />
                            {item.vote_average > 0 && (
                                <span className="absolute right-1.5 top-1.5 flex items-center gap-0.5 rounded bg-black/70 px-1.5 py-0.5 text-[11px] text-white">
                                    <Star size={10} className="text-yellow-400" fill="currentColor" />
                                    {item.vote_average.toFixed(1)}
                                </span>
                            )}
                        </div>
                        <p className="mt-1.5 truncate text-xs text-neutral-300 group-hover:text-white sm:text-sm">{item.title || item.name}</p>
                        <p className="text-[11px] text-neutral-500">{(item.release_date || item.first_air_date || "").slice(0, 4)}</p>
                    </button>
                ))}
            </div>

            {items && items.length > 12 && !showAll && (
                <div className="mt-5 text-center">
                    <button
                        onClick={() => setShowAll(true)}
                        className="rounded-full border border-white/15 px-5 py-2 text-sm text-neutral-200 transition hover:border-brand-red hover:text-white"
                    >
                        Show more
                    </button>
                </div>
            )}
        </section>
    );
}

export default MoreLikeThis;
