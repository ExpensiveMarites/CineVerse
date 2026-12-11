import { Link } from "react-router-dom";
import { Play, X } from "lucide-react";
import { getImageUrl } from "../../services/Api";
import { getWatchUrl, removeFromHistory, useWatchHistory } from "../../hooks/useWatchHistory";
import SectionHeader from "./SectionHeader";
import ScrollRow from "./ScrollRow";

const timeAgo = (ms) => {
    const mins = Math.round((Date.now() - ms) / 60000);
    if (mins < 60) return mins <= 1 ? "Just now" : `${mins} min ago`;
    const hours = Math.round(mins / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.round(hours / 24);
    return days === 1 ? "Yesterday" : `${days} days ago`;
};

// Shows what you played recently in this browser. Hidden when empty.
function ContinueWatching({ type }) {
    const items = useWatchHistory(type);
    if (items.length === 0) return null;

    return (
        <section className="mx-auto max-w-screen-2xl px-4 pt-8 sm:px-8 sm:pt-10">
            <SectionHeader title="Continue watching" subtitle="Pick up where you left off" />
            <ScrollRow>
                {items.slice(0, 12).map((item) => (
                    <div
                        key={`${item.type}-${item.id}`}
                        className="group relative w-[240px] shrink-0 snap-start sm:w-[300px]"
                    >
                        <Link
                            to={getWatchUrl(item)}
                            className="block overflow-hidden rounded-xl border border-white/10 bg-neutral-900 transition hover:border-brand-red"
                        >
                            <div className="relative aspect-video">
                                <img
                                    src={getImageUrl(item.backdrop_path || item.poster_path, "w500")}
                                    alt={item.title}
                                    loading="lazy"
                                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                                />
                                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent" />
                                <span className="absolute left-1/2 top-1/2 flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-brand-red/90 text-white opacity-0 transition group-hover:opacity-100">
                                    <Play size={20} fill="currentColor" />
                                </span>
                                <div className="absolute inset-x-0 bottom-0 p-3">
                                    <p className="truncate font-semibold text-white">{item.title}</p>
                                    <p className="truncate text-xs text-neutral-300">
                                        {item.type === "tv"
                                            ? `S${item.season} · E${item.episode}${item.episodeName ? ` · ${item.episodeName}` : ""}`
                                            : "Movie"}
                                    </p>
                                </div>
                            </div>
                            <div className="flex items-center justify-between px-3 py-2 text-xs text-neutral-400">
                                <span>{timeAgo(item.updatedAt)}</span>
                                <span className="text-brand-red">Resume</span>
                            </div>
                        </Link>
                        <button
                            onClick={() => removeFromHistory(item.id, item.type)}
                            aria-label={`Remove ${item.title} from continue watching`}
                            title="Remove"
                            className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-black/70 text-neutral-950 transition hover:bg-brand-red sm:opacity-0 sm:group-hover:opacity-100"
                        >
                            <X size={14} />
                        </button>
                    </div>
                ))}
            </ScrollRow>
        </section>
    );
}

export default ContinueWatching;
