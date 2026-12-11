import { useSearchParams } from "react-router-dom";
import { useMovies } from "../context/MoviesContext";
import { useGenreCovers } from "../hooks/useGenreCovers";
import GenreTile from "../components/HomeComponents/GenreTile";

export function TypeSwitch({ value, onChange }) {
    return (
        <div className="inline-flex rounded-full border border-white/10 bg-white/5 p-1">
            {[
                { id: "movie", label: "Movies" },
                { id: "tv", label: "TV shows" },
            ].map((t) => (
                <button
                    key={t.id}
                    onClick={() => onChange(t.id)}
                    className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${
                        value === t.id ? "bg-brand-red text-neutral-950" : "text-neutral-300 hover:text-neutral-950"
                    }`}
                >
                    {t.label}
                </button>
            ))}
        </div>
    );
}

// All genres as picture tiles, with a Movies / TV shows switch.
function GenresPage() {
    const [params, setParams] = useSearchParams();
    const type = params.get("type") === "tv" ? "tv" : "movie";
    const { genres, tvGenres } = useMovies();
    const list = type === "movie" ? genres : tvGenres;
    const getCover = useGenreCovers(type, list);

    return (
        <div className="min-h-screen bg-transparent pb-16 pt-24 text-white sm:pt-28">
            <div className="mx-auto max-w-screen-2xl px-4 sm:px-8">
                <div className="mb-6 flex flex-wrap items-end justify-between gap-4 sm:mb-8">
                    <div>
                        <h1 className="text-3xl font-bold sm:text-4xl">Genres</h1>
                        <p className="mt-1 text-sm text-neutral-400">
                            {list.length} {type === "movie" ? "movie" : "TV"} genres to explore
                        </p>
                    </div>
                    <TypeSwitch value={type} onChange={(t) => setParams({ type: t }, { replace: true })} />
                </div>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5">
                    {list.map((genre) => (
                        <GenreTile key={genre.id} genre={genre} type={type} cover={getCover(genre.id)} />
                    ))}
                    {list.length === 0 &&
                        Array.from({ length: 12 }).map((_, i) => (
                            <div key={i} className="aspect-[16/9] animate-pulse rounded-xl bg-white/5" />
                        ))}
                </div>
            </div>
        </div>
    );
}

export default GenresPage;
