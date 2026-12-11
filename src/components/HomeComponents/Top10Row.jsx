import { getImageUrl } from "../../services/Api";
import { useMovies } from "../../context/MoviesContext";
import SectionHeader from "./SectionHeader";
import ScrollRow from "./ScrollRow";

// Numbered "Top 10" row: big outlined rank next to each poster.
function Top10Row({ items = [], type = "movie", title = "Top 10 this week" }) {
    const { openMedia } = useMovies();
    const top = items.slice(0, 10);
    if (top.length === 0) return null;

    return (
        <section className="mx-auto max-w-screen-2xl px-4 pt-10 sm:px-8 sm:pt-14">
            <SectionHeader title={title} subtitle={type === "movie" ? "Most watched movies right now" : "Most watched shows right now"} />
            <ScrollRow className="gap-1 sm:gap-2">
                {top.map((item, i) => (
                    <button
                        key={item.id}
                        onClick={() => openMedia(item.id, type)}
                        className="group flex shrink-0 snap-start items-end text-left"
                        aria-label={`${i + 1}. ${item.title || item.name}`}
                    >
                        <span
                            className="top10-number -mr-4 select-none text-[110px] sm:-mr-6 sm:text-[150px] lg:text-[170px]"
                            aria-hidden="true"
                        >
                            {i + 1}
                        </span>
                        <div className="relative w-[110px] overflow-hidden rounded-lg border border-white/10 transition group-hover:border-brand-red sm:w-[140px] lg:w-[160px]">
                            <img
                                src={getImageUrl(item.poster_path, "w342")}
                                alt={item.title || item.name}
                                loading="lazy"
                                className="aspect-[2/3] w-full object-cover transition duration-500 group-hover:scale-105"
                            />
                            <span className="absolute right-1.5 top-1.5 rounded bg-black/75 px-1.5 py-0.5 text-[11px] text-yellow-400">
                                ★ {item.vote_average?.toFixed(1)}
                            </span>
                        </div>
                    </button>
                ))}
            </ScrollRow>
        </section>
    );
}

export default Top10Row;
