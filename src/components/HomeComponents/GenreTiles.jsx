import { Link } from "react-router-dom";
import { LayoutGrid } from "lucide-react";
import { useMovies } from "../../context/MoviesContext";
import { useGenreCovers } from "../../hooks/useGenreCovers";
import SectionHeader from "./SectionHeader";
import GenreTile from "./GenreTile";

// "Browse by genre" picture tiles on the home / TV pages.
function GenreTiles({ type = "movie" }) {
    const { genres, tvGenres } = useMovies();
    const list = (type === "movie" ? genres : tvGenres).slice(0, 11);
    const getCover = useGenreCovers(type, list);

    if (list.length === 0) return null;

    return (
        <section className="mx-auto max-w-screen-2xl px-4 pt-10 sm:px-8 sm:pt-14">
            <SectionHeader title="Browse by genre" to={`/genres?type=${type}`} linkLabel="All genres" />
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
                {list.map((genre) => (
                    <GenreTile key={genre.id} genre={genre} type={type} cover={getCover(genre.id)} />
                ))}
                <Link
                    to={`/genres?type=${type}`}
                    className="flex aspect-[16/9] flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-white/20 text-neutral-300 transition hover:border-brand-red hover:text-white"
                >
                    <LayoutGrid size={22} />
                    <span className="text-sm font-semibold">All genres</span>
                </Link>
            </div>
        </section>
    );
}

export default GenreTiles;
