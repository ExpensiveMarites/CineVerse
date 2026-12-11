import React from "react";
import SpotlightStage from "../components/HomeComponents/SpotlightStage";
import ContinueWatching from "../components/HomeComponents/ContinueWatching";
import Top10Row from "../components/HomeComponents/Top10Row";
import GenreTiles from "../components/HomeComponents/GenreTiles";
import PosterRow from "../components/HomeComponents/PosterRow";
import { useMovies } from "../context/MoviesContext";
import { LoadError } from "./MovieContent";

function TVShowContent() {
    const { trendingTV, popularTV, topRatedTV, error } = useMovies();

    if (error) return <LoadError error={error} what="TV shows" />;

    return (
        <div className="bg-transparent pb-16">
            <SpotlightStage items={trendingTV} type="tv" label="Trending series" />
            <ContinueWatching type="tv" />
            <Top10Row items={trendingTV} type="tv" title="Top 10 shows this week" />
            <PosterRow
                id="popular-tv"
                title="Popular TV shows"
                subtitle="Most watched series right now"
                items={popularTV}
                type="tv"
            />
            <GenreTiles type="tv" />
            <PosterRow
                id="top-rated-tv"
                title="Top rated TV shows"
                subtitle="Highest rated series of all time"
                items={topRatedTV}
                type="tv"
            />
        </div>
    );
}

export default TVShowContent;
