import { getImageUrl } from "../../services/Api";
import { useMovies } from "../../context/MoviesContext";
import SectionHeader from "./SectionHeader";
import ScrollRow from "./ScrollRow";

export function PosterCard({ item, type, className = "" }) {
    const { openMedia } = useMovies();
    const mediaType = type || item.media_type || item.mediaType || "movie";
    const title = item.title || item.name;
    const year = (item.release_date || item.first_air_date || "").slice(0, 4);

    return (
        <button onClick={() => openMedia(item.id, mediaType)} className={`group text-left ${className}`}>
            <div className="relative overflow-hidden rounded-xl border border-white/10 bg-neutral-900 transition group-hover:border-brand-red">
                <img
                    src={getImageUrl(item.poster_path, "w342")}
                    alt={title}
                    loading="lazy"
                    className="aspect-[2/3] w-full object-cover transition duration-500 group-hover:scale-105"
                />
                {item.vote_average > 0 && (
                    <span className="absolute right-1.5 top-1.5 rounded bg-black/75 px-1.5 py-0.5 text-[11px] text-yellow-400">
                        ★ {item.vote_average.toFixed(1)}
                    </span>
                )}
            </div>
            <p className="mt-2 truncate text-sm font-medium text-white">{title}</p>
            <p className="text-xs text-neutral-500">{year || "—"}</p>
        </button>
    );
}

function PosterRow({ title, subtitle, items = [], type = "movie", id, to }) {
    if (!items.length) return null;
    return (
        <section id={id} className="mx-auto max-w-screen-2xl scroll-mt-24 px-4 pt-10 sm:px-8 sm:pt-14">
            <SectionHeader title={title} subtitle={subtitle} to={to} />
            <ScrollRow>
                {items.map((item) => (
                    <PosterCard
                        key={item.id}
                        item={item}
                        type={type}
                        className="w-[130px] shrink-0 snap-start sm:w-[160px] lg:w-[180px]"
                    />
                ))}
            </ScrollRow>
        </section>
    );
}

export default PosterRow;
