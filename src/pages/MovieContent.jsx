import React from "react";
import SpotlightStage from "../components/HomeComponents/SpotlightStage";
import ContinueWatching from "../components/HomeComponents/ContinueWatching";
import Top10Row from "../components/HomeComponents/Top10Row";
import GenreTiles from "../components/HomeComponents/GenreTiles";
import PosterRow from "../components/HomeComponents/PosterRow";
import { useMovies } from "../context/MoviesContext";

function LoadError({ error, what }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-transparent text-white">
      <div className="text-center">
        <h2 className="mt-4 text-2xl font-bold">Couldn't load {what}</h2>
        <p className="mt-2 text-neutral-400">{error}</p>
        <button
          onClick={() => window.location.reload()}
          className="mt-6 rounded-lg bg-brand-red px-6 py-2 text-neutral-950 hover:bg-red-700"
        >
          Try again
        </button>
      </div>
    </div>
  );
}

export { LoadError };

// Layout A ("Cinematic"): hero + up next, continue watching, top 10,
// genre tiles, then poster rows.
function MovieContent() {
  const { trendingMovies, popularMovies, topRatedMovies, error } = useMovies();

  if (error) return <LoadError error={error} what="movies" />;

  return (
    <div className="bg-transparent pb-16">
      <SpotlightStage items={trendingMovies} type="movie" label="Now showing" />
      <ContinueWatching />
      <Top10Row items={trendingMovies} type="movie" />
      <PosterRow
        id="popular"
        title="Popular movies"
        subtitle="What people are watching right now"
        items={popularMovies}
        type="movie"
      />
      <GenreTiles type="movie" />
      <PosterRow
        id="top-rated"
        title="Top rated movies"
        subtitle="Highest rated of all time"
        items={topRatedMovies}
        type="movie"
      />
    </div>
  );
}

export default MovieContent;
