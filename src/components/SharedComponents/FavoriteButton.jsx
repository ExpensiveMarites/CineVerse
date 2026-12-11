import { Heart } from "lucide-react";
import { useMovies } from "../../context/MoviesContext";

// Heart toggle: adds to Favorites, or removes if it's already there.
// variant "full" = wide button with text, "icon" = round heart only.
function FavoriteButton({ item, type, variant = "full", className = "" }) {
    const { favorites, addToFavorites, removeFromFavorites } = useMovies();
    if (!item) return null;

    const isFavorite = favorites.some((f) => f.id === item.id && f.mediaType === type);
    const toggle = () => (isFavorite ? removeFromFavorites(item.id, type) : addToFavorites(item, type));
    const label = isFavorite ? "Remove from Favorites" : "Add to Favorites";

    if (variant === "icon") {
        return (
            <button
                onClick={toggle}
                aria-label={label}
                aria-pressed={isFavorite}
                title={label}
                className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full border transition ${
                    isFavorite
                        ? "border-brand-red bg-brand-red/15 text-brand-red"
                        : "border-white/30 text-white hover:border-white hover:bg-white/10"
                } ${className}`}
            >
                <Heart size={20} fill={isFavorite ? "currentColor" : "none"} />
            </button>
        );
    }

    return (
        <button
            onClick={toggle}
            aria-pressed={isFavorite}
            className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-6 py-3 font-semibold transition ${
                isFavorite
                    ? "border border-brand-red bg-brand-red/15 text-white hover:bg-brand-red/25"
                    : "bg-neutral-800 text-white hover:bg-neutral-700"
            } ${className}`}
        >
            <Heart size={18} fill={isFavorite ? "currentColor" : "none"} className={isFavorite ? "text-brand-red" : ""} />
            {isFavorite ? "In Favorites" : "Add to Favorites"}
        </button>
    );
}

export default FavoriteButton;
