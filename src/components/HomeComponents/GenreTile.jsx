import { Link } from "react-router-dom";
import { getImageUrl } from "../../services/Api";

const formatCount = (n) => (n >= 20000 ? "20k+" : n >= 1000 ? `${(n / 1000).toFixed(n >= 10000 ? 0 : 1)}k` : String(n));

function GenreTile({ genre, type, cover, className = "" }) {
    return (
        <Link
            to={`/genre/${type}/${genre.id}`}
            className={`group relative block aspect-[16/9] overflow-hidden rounded-xl border border-white/10 bg-neutral-900 transition hover:border-brand-red ${className}`}
        >
            {cover?.backdrop && (
                <img
                    src={getImageUrl(cover.backdrop, "w780")}
                    alt=""
                    loading="lazy"
                    className="absolute inset-0 h-full w-full object-cover opacity-70 transition duration-500 group-hover:scale-110 group-hover:opacity-90"
                />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-black/10" />
            <div className="absolute inset-x-0 bottom-0 p-3 sm:p-4">
                <p className="text-base font-bold text-white sm:text-lg">{genre.name}</p>
                {cover?.total > 0 && <p className="text-xs text-neutral-300">{formatCount(cover.total)} titles</p>}
            </div>
            <span className="absolute inset-x-0 bottom-0 h-0.5 origin-left scale-x-0 bg-brand-red transition group-hover:scale-x-100" />
        </Link>
    );
}

export default GenreTile;
