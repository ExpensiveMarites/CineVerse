const API_KEY = "41f5760a47d628244e79423b6ce18616";
const BASE_URL = "https://api.themoviedb.org/3";

// Each server builds its own URL, because providers don't all use the same
// format for TV episodes. Checked 2026-12: VidSrc (vsembed.ru) showed
// "MEDIA NOT FOUND" for every movie and episode, and VidCore loaded a blank
// page, so both were replaced with VidLink.
export const EMBED_SERVERS = [
    {
        id: "vidzee",
        name: "Vidzee",
        movieUrl: (id) => `https://player.vidzee.wtf/embed/movie/${id}`,
        tvUrl: (id, s, e) => `https://player.vidzee.wtf/embed/tv/${id}/${s}/${e}`,
    },
    {
        id: "vidlink",
        name: "VidLink",
        movieUrl: (id) => `https://vidlink.pro/movie/${id}`,
        tvUrl: (id, s, e) => `https://vidlink.pro/tv/${id}/${s}/${e}`,
    },
    {
        id: "vidrock",
        name: "VidRock",
        movieUrl: (id) => `https://vidrock.to/movie/${id}`,
        tvUrl: (id, s, e) => `https://vidrock.to/tv/${id}/${s}/${e}`,
    },
    {
        id: "vidfast",
        name: "VidFast",
        movieUrl: (id) => `https://vidfast.vc/movie/${id}`,
        tvUrl: (id, s, e) => `https://vidfast.vc/tv/${id}/${s}/${e}`,
    },
];

// TRENDING
export const fetchTrendingMovies = async () => {
    try {
        const response = await fetch(
            `${BASE_URL}/trending/movie/week?api_key=${API_KEY}&language=en-US`
        );

        const data = await response.json();
        return data.results;
    } catch (error) {
        console.error("Error fetching trending movies", error);
        return [];
    }
};

// POPULAR
export const fetchPopularMovies = async () => {
    try {
        const response = await fetch(
            `${BASE_URL}/movie/popular?api_key=${API_KEY}&language=en-US&page=1`
        );

        const data = await response.json();
        return data.results;
    } catch (error) {
        console.error("Error fetching popular movies", error);
        return [];
    }
};

// TOP RATED
export const fetchTopRatedMovies = async () => {
    try {
        const response = await fetch(
            `${BASE_URL}/movie/top_rated?api_key=${API_KEY}&language=en-US&page=1`
        );

        const data = await response.json();
        return data.results;
    } catch (error) {
        console.error("Error fetching top rated movies", error);
        return [];
    }
};

// BY GENRE
// export const fetchMoviesByGenre = async (genreId) => {
//     try {
//         const response = await fetch(
//             `${BASE_URL}/discover/movie?api_key=${API_KEY}&language=en-US&with_genres=${genreId}&page=1`
//         );

//         const data = await response.json();
//         return data.results;
//     } catch (error) {
//         console.error("Error fetching movies by genre", error);
//         return [];
//     }
// };

export const fetchMoviesByGenre = async (genreId, page = 1) => {
    try {
        const response = await fetch(
            `${BASE_URL}/discover/movie?api_key=${API_KEY}&language=en-US&with_genres=${genreId}&page=${page}`
        );

        const data = await response.json();
        return data.results;
    } catch (error) {
        console.error("Error fetching movies by genre", error);
        return [];
    }
};


// GENRES
export const fetchGenres = async () => {
    try {
        const response = await fetch(
            `${BASE_URL}/genre/movie/list?api_key=${API_KEY}&language=en-US`
        );

        const data = await response.json();
        return data.genres;
    } catch (error) {
        console.error("Error fetching genres", error);
        return [];
    }
};

// MOVIE DETAILS
export const fetchMovieDetails = async (movieId) => {
    try {
        const response = await fetch(
            `${BASE_URL}/movie/${movieId}?api_key=${API_KEY}&language=en-US`
        );

        const data = await response.json();
        return data;
    } catch (error) {
        console.error("Error fetching movie details", error);
        return null;
    }
};

// SEARCH
export const fetchSearchMovies = async (query) => {
    try {
        const encodedQuery = encodeURIComponent(query.trim());
        const response = await fetch(
            `${BASE_URL}/search/movie?api_key=${API_KEY}&language=en-US&query=${encodedQuery}&page=1&include_adult=false`
        );

        const data = await response.json();
        return data.results;
    } catch (error) {
        console.error("Error fetching search movies", error);
        return [];
    }
};

// IMAGE HELPER
export const getImageUrl = (path, size = "original") => {
    if (!path)
        return "https://via.placeholder.com/400x600?text=No+Image+Available";
    return `https://image.tmdb.org/t/p/${size}${path}`;
};


export const fetchMovieVideos = async (movieId) => {
    try {
        const response = await fetch(
            `${BASE_URL}/movie/${movieId}/videos?api_key=${API_KEY}&language=en-US`
        );

        const data = await response.json();

        if (!data.results) return [];

        // 🎯 Rank videos instead of filtering by YouTube
        const sortedVideos = data.results
            .filter((video) => video.type === "Trailer" || video.type === "Teaser")
            .sort((a, b) => {
                // 1. Official first
                if (a.official && !b.official) return -1;
                if (!a.official && b.official) return 1;

                // 2. Trailer before Teaser
                if (a.type === "Trailer" && b.type !== "Trailer") return -1;
                if (a.type !== "Trailer" && b.type === "Trailer") return 1;

                return 0;
            });

        return sortedVideos;
    } catch (error) {
        console.error("Error fetching movie videos", error);
        return [];
    }
};

export const getVidSrcMovieUrl = (movieId) => {
    return {
        providers: EMBED_SERVERS.map((server) =>
            server.movieUrl(movieId)
        ),
    };
};

export const getVidSrcTVUrl = (tvId, season, episode) => {
    return {
        providers: EMBED_SERVERS.map((server) =>
            server.tvUrl(tvId, season, episode)
        ),
    };
};

// export const getVidSrcMovieUrl = (movieId) => {
//     return `https://vidsrc.io/embed/movie${movieId}?autoplay=1`;
// };


// TV SHOWS API

export const fetchTrendingTVShows = async () => {
    try {
        const response = await fetch(
            `${BASE_URL}/trending/tv/week?api_key=${API_KEY}&language=en-US`
        );

        const data = await response.json();
        return data.results;
    } catch (error) {
        console.error("Error fetching trending TV shows", error);
        return [];
    }
};

export const fetchPopularTVShows = async () => {
    try {
        const response = await fetch(
            `${BASE_URL}/tv/popular?api_key=${API_KEY}&language=en-US&page=1`
        );

        const data = await response.json();
        return data.results;
    } catch (error) {
        console.error("Error fetching popular TV shows", error);
        return [];
    }
};

export const fetchTopRatedTVShows = async () => {
    try {
        const response = await fetch(
            `${BASE_URL}/tv/top_rated?api_key=${API_KEY}&language=en-US&page=1`
        );

        const data = await response.json();
        return data.results;
    } catch (error) {
        console.error("Error fetching top rated TV shows", error);
        return [];
    }
};

export const fetchTVShowDetails = async (tvId) => {
    try {
        const response = await fetch(
            `${BASE_URL}/tv/${tvId}?api_key=${API_KEY}&language=en-US`
        );

        const data = await response.json();
        return data;
    } catch (error) {
        console.error("Error fetching TV show details", error);
        return null;
    }
};

export const fetchSearchTVShows = async (query) => {
    try {
        const encodedQuery = encodeURIComponent(query.trim());
        const response = await fetch(
            `${BASE_URL}/search/tv?api_key=${API_KEY}&language=en-US&query=${encodedQuery}&page=1&include_adult=false`
        );

        const data = await response.json();
        return data.results;
    } catch (error) {
        console.error("Error searching TV shows", error);
        return [];
    }
};

export const fetchTVShowVideos = async (tvId) => {
    try {
        const response = await fetch(
            `${BASE_URL}/tv/${tvId}/videos?api_key=${API_KEY}&language=en-US`
        );

        const data = await response.json();

        if (!data.results) return [];

        return data.results.filter(
            (video) => video.type === "Trailer" || video.type === "Teaser"
        );
    } catch (error) {
        console.error("Error fetching TV videos", error);
        return [];
    }
};

export const fetchMovieRecommendations = async (movieId) => {
    try {
        const response = await fetch(
            `${BASE_URL}/movie/${movieId}/recommendations?api_key=${API_KEY}&language=en-US&page=1`
        );

        const data = await response.json();
        return data.results || [];
    } catch (error) {
        console.error("Error fetching movie recommendations", error);
        return [];
    }
};

export const fetchTVRecommendations = async (tvId) => {
    try {
        const response = await fetch(
            `${BASE_URL}/tv/${tvId}/recommendations?api_key=${API_KEY}&language=en-US&page=1`
        );

        const data = await response.json();
        return data.results || [];
    } catch (error) {
        console.error("Error fetching TV recommendations", error);
        return [];
    }
};
export const getEmbedUrls = ({ id, type, season, episode }) => {
    const mediaId = Number(id);

    if (!Number.isInteger(mediaId) || mediaId <= 0) return [];

    if (type === "movie") {
        return getVidSrcMovieUrl(mediaId).providers;
    }

    if (type === "tv") {
        const seasonNumber = Number(season);
        const episodeNumber = Number(episode);

        if (
            !Number.isInteger(seasonNumber) ||
            !Number.isInteger(episodeNumber) ||
            seasonNumber <= 0 ||
            episodeNumber <= 0
        ) {
            return [];
        }

        return getVidSrcTVUrl(mediaId, seasonNumber, episodeNumber).providers;
    }

    return [];
};

export const fetchTVSeasons = async (tvId) => {
    try {
        const res = await fetch(
            `${BASE_URL}/tv/${tvId}?api_key=${API_KEY}&language=en-US`
        );

        const data = await res.json();
        return data.seasons;
    } catch (err) {
        console.error(err);
        return [];
    }
};

export const fetchSeasonDetails = async (tvId, seasonNumber) => {
    try {
        const res = await fetch(
            `${BASE_URL}/tv/${tvId}/season/${seasonNumber}?api_key=${API_KEY}&language=en-US`
        );

        const data = await res.json();
        return data.episodes;
    } catch (err) {
        console.error(err);
        return [];
    }
};

export const fetchTVGenres = async () => {
    try {
        const res = await fetch(
            `${BASE_URL}/genre/tv/list?api_key=${API_KEY}&language=en-US`
        );
        const data = await res.json();
        return data.genres;
    } catch (error) {
        console.error("Error fetching TV genres", error);
        return [];
    }
};

export const fetchTVByGenre = async (genreId, page = 1) => {
    try {
        const res = await fetch(
            `${BASE_URL}/discover/tv?api_key=${API_KEY}&language=en-US&with_genres=${genreId}&page=${page}`
        );

        const data = await res.json();
        return data.results;
    } catch (error) {
        console.error("Error fetching TV shows by genre", error);
        return [];
    }
};


// SEARCH (movies + TV in one request, people filtered out)
export const fetchSearchMulti = async (query, page = 1) => {
    try {
        const encodedQuery = encodeURIComponent(query.trim());
        const response = await fetch(
            `${BASE_URL}/search/multi?api_key=${API_KEY}&language=en-US&query=${encodedQuery}&page=${page}&include_adult=false`
        );
        const data = await response.json();
        return (data.results || []).filter(
            (item) => item.media_type === "movie" || item.media_type === "tv"
        );
    } catch (error) {
        console.error("Error searching", error);
        return [];
    }
};

// DISCOVER with server-side sort and filters (used by the genre pages)
// sort: "popular" | "top" | "newest"; year: number | ""; minRating: number | 0
export const fetchDiscover = async (type, { genreId, page = 1, sort = "popular", year = "", minRating = 0 } = {}) => {
    const isMovie = type === "movie";
    const params = new URLSearchParams({
        api_key: API_KEY,
        language: "en-US",
        page: String(page),
        include_adult: "false",
    });
    if (genreId) params.set("with_genres", String(genreId));

    if (sort === "top") {
        params.set("sort_by", "vote_average.desc");
        params.set("vote_count.gte", "300");
    } else if (sort === "newest") {
        params.set("sort_by", isMovie ? "primary_release_date.desc" : "first_air_date.desc");
        params.set("vote_count.gte", "20");
        params.set(isMovie ? "primary_release_date.lte" : "first_air_date.lte", new Date().toISOString().slice(0, 10));
    } else {
        params.set("sort_by", "popularity.desc");
    }

    if (year) params.set(isMovie ? "primary_release_year" : "first_air_date_year", String(year));
    if (minRating) {
        params.set("vote_average.gte", String(minRating));
        if (!params.has("vote_count.gte")) params.set("vote_count.gte", "50");
    }

    try {
        const response = await fetch(`${BASE_URL}/discover/${isMovie ? "movie" : "tv"}?${params}`);
        const data = await response.json();
        return { results: data.results || [], totalPages: data.total_pages || 1, totalResults: data.total_results || 0 };
    } catch (error) {
        console.error("Error discovering titles", error);
        return { results: [], totalPages: 1, totalResults: 0 };
    }
};
