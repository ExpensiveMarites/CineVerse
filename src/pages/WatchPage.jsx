import React, { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { ChevronLeft, ChevronRight, Maximize2, Minimize2 } from "lucide-react";
import {
    EMBED_SERVERS,
    fetchMovieDetails,
    fetchMovieRecommendations,
    fetchSeasonDetails,
    fetchTVRecommendations,
    fetchTVShowDetails,
    getImageUrl,
} from "../services/Api";
import { useMovies } from "../context/MoviesContext";
import { recordWatch } from "../hooks/useWatchHistory";

const DEFAULT_SERVER_ID = "vidzee";
const SERVER_STORAGE_KEY = "cineverse:server";

// Remember the last server the user picked, but fall back if it was removed.
const getInitialServerId = () => {
    try {
        const saved = localStorage.getItem(SERVER_STORAGE_KEY);
        if (saved && EMBED_SERVERS.some((server) => server.id === saved)) return saved;
    } catch {
        // localStorage can be unavailable (private mode); ignore.
    }
    return DEFAULT_SERVER_ID;
};

const readPositiveInt = (value) => {
    const n = Number(value);
    return Number.isInteger(n) && n > 0 ? n : null;
};

// Episodes with no air date, or one in the future, usually have no stream yet.
const isUnaired = (ep) => !ep?.air_date || new Date(ep.air_date) > new Date();

function WatchPage() {
    const { mediaType, id } = useParams();
    const navigate = useNavigate();
    const location = useLocation();
    const { openMedia } = useMovies();

    const mediaId = Number(id);
    const isMovie = mediaType === "movie";

    const [details, setDetails] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [season, setSeason] = useState(1);
    const [episode, setEpisode] = useState(1);
    const [serverId, setServerId] = useState(getInitialServerId);
    const [playerExpanded, setPlayerExpanded] = useState(false);
    const [recommendations, setRecommendations] = useState([]);
    const [seasonEpisodes, setSeasonEpisodes] = useState([]);

    // When stepping back into the previous season we want its LAST episode.
    const pendingEpisodeRef = useRef(null);

    useEffect(() => {
        try {
            localStorage.setItem(SERVER_STORAGE_KEY, serverId);
        } catch {
            // ignore
        }
    }, [serverId]);

    // "Expand player" fills the browser window (not the whole monitor like the
    // player's own fullscreen button). Esc closes it and the page stops scrolling.
    useEffect(() => {
        if (!playerExpanded) return;

        const handleKeyDown = (event) => {
            if (event.key === "Escape") setPlayerExpanded(false);
        };

        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        window.addEventListener("keydown", handleKeyDown);

        return () => {
            document.body.style.overflow = previousOverflow;
            window.removeEventListener("keydown", handleKeyDown);
        };
    }, [playerExpanded]);

    useEffect(() => {
        window.scrollTo(0, 0);
        setPlayerExpanded(false);
        const timer = setTimeout(() => window.scrollTo(0, 0), 100);
        return () => clearTimeout(timer);
    }, [mediaId, mediaType]);

    useEffect(() => {
        if (!mediaId || !mediaType) return;

        let cancelled = false;
        const load = async () => {
            try {
                setLoading(true);
                setError(null);
                setDetails(null);
                setSeasonEpisodes([]);

                const data = isMovie
                    ? await fetchMovieDetails(mediaId)
                    : await fetchTVShowDetails(mediaId);

                if (cancelled) return;
                if (!data || data.success === false) throw new Error("Not found");
                setDetails(data);

                if (!isMovie) {
                    // Respect ?season=&episode= from the link (episode guide, refresh, share).
                    // Before, this always reset to the first season, so picking
                    // S3E5 on the show page actually played S1E5.
                    const params = new URLSearchParams(window.location.search);
                    const querySeason = readPositiveInt(params.get("season"));
                    const queryEpisode = readPositiveInt(params.get("episode"));
                    const seasonNumbers = (data.seasons || [])
                        .filter((s) => s.season_number > 0)
                        .map((s) => s.season_number);
                    const seasonExists = seasonNumbers.includes(querySeason);

                    setSeason(seasonExists ? querySeason : (seasonNumbers[0] ?? 1));
                    setEpisode(seasonExists && queryEpisode ? queryEpisode : 1);
                }
            } catch {
                if (!cancelled) setError("Unable to load details.");
            } finally {
                if (!cancelled) setLoading(false);
            }
        };

        load();
        return () => {
            cancelled = true;
        };
    }, [mediaId, mediaType, isMovie]);

    const detailsId = details?.id;
    const realSeasons = useMemo(
        () =>
            (details?.seasons || [])
                .filter((s) => s.season_number > 0)
                .map((s) => s.season_number),
        [details]
    );

    useEffect(() => {
        // Wait for the show details so we don't fetch season 1 before the
        // requested season is known.
        if (!mediaId || isMovie || detailsId !== mediaId) return;

        let cancelled = false;
        setSeasonEpisodes([]);

        const load = async () => {
            try {
                const data = (await fetchSeasonDetails(mediaId, season)) || [];
                if (cancelled) return;

                setSeasonEpisodes(data);

                const pending = pendingEpisodeRef.current;
                pendingEpisodeRef.current = null;
                setEpisode((prevEpisode) => {
                    if (data.length === 0) return prevEpisode;
                    if (pending === "last") {
                        const aired = data.filter((ep) => !isUnaired(ep));
                        return (aired.at(-1) || data.at(-1)).episode_number;
                    }
                    if (!data.some((ep) => ep.episode_number === prevEpisode)) {
                        return data[0].episode_number;
                    }
                    return prevEpisode;
                });
            } catch (err) {
                console.error(err);
            }
        };

        load();
        return () => {
            cancelled = true;
        };
    }, [mediaId, season, isMovie, detailsId]);

    // Keep the URL in sync so refresh / share / back keeps the same episode.
    useEffect(() => {
        if (isMovie || detailsId !== mediaId) return;
        const params = new URLSearchParams(location.search);
        if (params.get("season") === String(season) && params.get("episode") === String(episode)) return;
        params.set("season", String(season));
        params.set("episode", String(episode));
        navigate({ search: `?${params.toString()}` }, { replace: true });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [season, episode, isMovie, detailsId, mediaId]);

    useEffect(() => {
        if (!mediaId || !mediaType) return;

        let cancelled = false;
        const loadRecommendations = async () => {
            try {
                const data = isMovie
                    ? await fetchMovieRecommendations(mediaId)
                    : await fetchTVRecommendations(mediaId);
                if (!cancelled) setRecommendations(data || []);
            } catch (err) {
                console.error(err);
            }
        };

        loadRecommendations();
        return () => {
            cancelled = true;
        };
    }, [mediaId, mediaType, isMovie]);

    const selectedServer = EMBED_SERVERS.find((server) => server.id === serverId) || EMBED_SERVERS[0];
    const embedUrl = isMovie
        ? selectedServer.movieUrl(mediaId)
        : selectedServer.tvUrl(mediaId, season, episode);

    const selectSeason = (nextSeason, which = "first") => {
        if (!realSeasons.includes(nextSeason)) return;
        pendingEpisodeRef.current = which;
        setSeason(nextSeason);
        setEpisode(1);
    };

    // Old version used seasons.length as the max, which is off by one when a
    // show has "Specials" (season 0) and breaks when season numbers have gaps.
    const changeSeason = (value) => {
        const next = realSeasons[realSeasons.indexOf(season) + value];
        if (next !== undefined) selectSeason(next);
    };

    const seasonIndex = realSeasons.indexOf(season);
    const episodeIndex = seasonEpisodes.findIndex((ep) => ep.episode_number === episode);
    const nextEpisodeData = seasonEpisodes[episodeIndex + 1];
    const hasPrevSeason = seasonIndex > 0;
    const hasNextSeason = seasonIndex >= 0 && seasonIndex < realSeasons.length - 1;
    const canGoPrev = episodeIndex > 0 || hasPrevSeason;
    const canGoNext = nextEpisodeData ? !isUnaired(nextEpisodeData) : hasNextSeason;

    // − / + walk through episodes and roll over into the previous/next season.
    const changeEpisode = (value) => {
        if (episodeIndex === -1) return;
        const target = seasonEpisodes[episodeIndex + value];
        if (target) {
            setEpisode(target.episode_number);
            return;
        }
        const nextSeason = realSeasons[seasonIndex + value];
        if (nextSeason !== undefined) selectSeason(nextSeason, value < 0 ? "last" : "first");
    };

    // Keep the current episode visible inside the guide (scrolls the list only, not the page).
    const episodeListRef = useRef(null);
    useEffect(() => {
        const list = episodeListRef.current;
        const active = list?.querySelector("[data-active]");
        if (!list || !active) return;
        const top = active.offsetTop - list.offsetTop;
        if (top < list.scrollTop || top + active.offsetHeight > list.scrollTop + list.clientHeight) {
            list.scrollTop = top - 8;
        }
    }, [episode, seasonEpisodes]);

    const currentEpisodeData = seasonEpisodes[episodeIndex];

    // Save to "Continue watching" once the right title/episode is on screen.
    const episodeName = currentEpisodeData?.name || "";
    useEffect(() => {
        if (!details || details.id !== mediaId) return;
        if (!isMovie && (!seasonEpisodes.length || episodeIndex === -1)) return;
        recordWatch({
            id: mediaId,
            type: isMovie ? "movie" : "tv",
            title: details.title || details.name,
            poster_path: details.poster_path,
            backdrop_path: details.backdrop_path,
            season: isMovie ? null : season,
            episode: isMovie ? null : episode,
            episodeName,
        });
    }, [details, mediaId, isMovie, season, episode, episodeName, seasonEpisodes.length, episodeIndex]);
    const hasEpisodeControls = !isMovie && seasonEpisodes.length > 0;

    const title = isMovie ? details?.title : details?.name;
    const year = isMovie
        ? details?.release_date?.split("-")[0]
        : details?.first_air_date?.split("-")[0];

    const handleBack = () => {
        if (window.history.length > 1) {
            navigate(-1);
            return;
        }
        navigate("/");
    };

    if (!mediaId || !mediaType) {
        return <div className="min-h-screen bg-neutral-950 text-white flex items-center justify-center">Invalid content.</div>;
    }

    if (loading) {
        return <div className="min-h-screen bg-neutral-950 text-white flex items-center justify-center">Loading content...</div>;
    }

    if (error || !details) {
        return (
            <div className="min-h-screen bg-neutral-950 text-white flex items-center justify-center">
                <div className="text-center max-w-lg px-4">
                    <p className="text-lg font-semibold">{error || "Failed to load watch content."}</p>
                    <button
                        onClick={handleBack}
                        className="mt-6 bg-red-600 hover:bg-red-700 px-5 py-3 rounded-full text-white"
                    >
                        Go Back
                    </button>
                </div>
            </div>
        );
    }

    const stepButton =
        "inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/5 text-white transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-30";

    return (
        <div className="min-h-screen bg-neutral-950 text-white pb-14">
            <div className="relative pt-6">
                <div className="absolute inset-x-0 top-0 h-72 bg-gradient-to-b from-black via-transparent to-transparent pointer-events-none" />

                <div className="relative mx-auto w-full max-w-screen-2xl px-3 pt-16 sm:px-6 sm:pt-20 lg:px-8 xl:px-10">
                    <button
                        onClick={handleBack}
                        className="mb-4 inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-sm text-white transition hover:bg-white/15 sm:mb-6"
                    >
                        ← Back
                    </button>

                    <div className={`grid items-start gap-6 md:gap-8 ${isMovie ? "grid-cols-1" : "xl:grid-cols-[minmax(0,1fr)_360px] 2xl:grid-cols-[minmax(0,1fr)_400px]"}`}>
                        {/* MAIN CONTENT: player + about/details */}
                        <div className="min-w-0 space-y-6">
                            <div className="overflow-hidden rounded-2xl border border-white/10 bg-black/80 shadow-xl sm:rounded-[1.5rem]">
                                {/* Placeholder keeps the page from jumping while the player is expanded. */}
                                <div className={playerExpanded ? "aspect-video w-full bg-black" : "hidden"} />

                                {/*
                                  BUG FIX: this div used to get BOTH "relative" and "fixed".
                                  Tailwind's "relative" wins, so "Expand player" never filled the
                                  window and people fell back to the player's own fullscreen,
                                  which takes over the whole Chrome window/monitor.
                                */}
                                <div
                                    className={`group w-full bg-black ${
                                        playerExpanded
                                            ? "fixed inset-0 z-[1000] h-dvh"
                                            : "relative aspect-video"
                                    }`}
                                >
                                    <iframe
                                        key={`${mediaType}-${mediaId}-${serverId}-${season}-${episode}`}
                                        src={embedUrl}
                                        title="Watch player"
                                        className="h-full w-full border-0"
                                        allowFullScreen
                                        allow="autoplay; fullscreen; encrypted-media; picture-in-picture"
                                        referrerPolicy="origin"
                                        onLoad={() => {
                                            // Prevent iframe from stealing focus and scrolling page
                                            if (!playerExpanded) setTimeout(() => window.scrollTo(0, 0), 50);
                                        }}
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setPlayerExpanded((expanded) => !expanded)}
                                        aria-label={playerExpanded ? "Exit expanded player" : "Expand player to fill the window"}
                                        title={playerExpanded ? "Exit (Esc)" : "Fill the browser window"}
                                        aria-pressed={playerExpanded}
                                        className={`absolute left-1/2 top-2 z-10 inline-flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-black/70 px-3 py-1.5 text-xs text-white backdrop-blur transition hover:bg-black sm:text-sm ${
                                            playerExpanded ? "opacity-60 hover:opacity-100" : "opacity-80 sm:opacity-0 sm:group-hover:opacity-100 sm:focus:opacity-100"
                                        }`}
                                    >
                                        {playerExpanded ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
                                        <span>{playerExpanded ? "Exit (Esc)" : "Expand"}</span>
                                    </button>
                                </div>

                                <div className="flex flex-col gap-4 p-4 sm:p-6 lg:flex-row lg:items-end lg:justify-between">
                                    <div className="min-w-0">
                                        <h1 className="text-xl font-bold leading-tight sm:text-3xl">{title}</h1>
                                        <p className="mt-2 text-xs text-neutral-400 sm:text-sm">
                                            {year} • {isMovie ? "Movie" : "TV Series"}
                                            {!isMovie && ` • S${season} E${episode}`}
                                            {currentEpisodeData?.name && ` • ${currentEpisodeData.name}`}
                                        </p>
                                    </div>

                                    <div className="grid w-full grid-cols-1 gap-3 sm:grid-cols-2 lg:flex lg:w-auto lg:shrink-0">
                                        <div className="rounded-2xl border border-white/10 bg-white/5 p-3 lg:w-[200px]">
                                            <p className="text-xs uppercase tracking-[0.2em] text-neutral-400">Server</p>
                                            <select
                                                value={serverId}
                                                onChange={(e) => setServerId(e.target.value)}
                                                className="mt-2 w-full rounded-xl border border-white/10 bg-black px-3 py-2 text-sm text-white"
                                            >
                                                {EMBED_SERVERS.map((server) => (
                                                    <option key={server.id} value={server.id}>
                                                        {server.name}
                                                    </option>
                                                ))}
                                            </select>
                                            <p className="mt-2 text-[11px] text-neutral-500">Not playing? Try another server.</p>
                                        </div>

                                        {hasEpisodeControls && (
                                            <div className="rounded-2xl border border-white/10 bg-white/5 p-3">
                                                <p className="text-xs uppercase tracking-[0.2em] text-neutral-400">Episode</p>
                                                <div className="mt-2 flex items-center justify-between gap-2 lg:justify-start">
                                                    <button
                                                        onClick={() => changeEpisode(-1)}
                                                        disabled={!canGoPrev}
                                                        aria-label="Previous episode"
                                                        className={stepButton}
                                                    >
                                                        <ChevronLeft size={18} />
                                                    </button>
                                                    <span className="min-w-[64px] text-center text-base font-semibold">
                                                        S{season} · E{episode}
                                                    </span>
                                                    <button
                                                        onClick={() => changeEpisode(1)}
                                                        disabled={!canGoNext}
                                                        aria-label="Next episode"
                                                        className={stepButton}
                                                    >
                                                        <ChevronRight size={18} />
                                                    </button>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>

                            <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
                                <div className="rounded-3xl border border-white/10 bg-black/80 p-4 sm:p-6">
                                    <h2 className="text-xl font-semibold">About</h2>
                                    <p className="mt-4 text-sm leading-relaxed text-neutral-300 sm:text-base">
                                        {currentEpisodeData?.overview || details?.overview || "No description available."}
                                    </p>
                                </div>

                                <div className="rounded-3xl border border-white/10 bg-black/80 p-4 sm:p-6">
                                    <h2 className="text-xl font-semibold">Details</h2>
                                    <div className="mt-4 space-y-3 text-sm text-neutral-400">
                                        <p>
                                            <span className="font-semibold text-white">Genre:</span>{" "}
                                            {details?.genres?.map((g) => g.name).join(", ") || "N/A"}
                                        </p>
                                        <p>
                                            <span className="font-semibold text-white">Rating:</span>{" "}
                                            {details?.vote_average ? details.vote_average.toFixed(1) : "N/A"}
                                        </p>
                                        {!isMovie && (
                                            <>
                                                <p>
                                                    <span className="font-semibold text-white">Seasons:</span>{" "}
                                                    {details?.number_of_seasons || "N/A"}
                                                </p>
                                                <p>
                                                    <span className="font-semibold text-white">Episodes:</span>{" "}
                                                    {details?.number_of_episodes || "N/A"}
                                                </p>
                                            </>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* SIDEBAR: season selector + episode guide (TV only).
                            Below the player on phones/tablets, beside it on wide screens. */}
                        {!isMovie && (
                            <div className="flex min-w-0 flex-col gap-6 xl:sticky xl:top-24">
                                <div className="rounded-3xl border border-white/10 bg-black/80 p-4 sm:p-6">
                                    <p className="text-xs uppercase tracking-[0.2em] text-neutral-400">Season</p>
                                    <div className="mt-3 flex items-center gap-2">
                                        <button
                                            onClick={() => changeSeason(-1)}
                                            disabled={!hasPrevSeason}
                                            aria-label="Previous season"
                                            className={stepButton}
                                        >
                                            <ChevronLeft size={18} />
                                        </button>

                                        <select
                                            value={season}
                                            onChange={(e) => selectSeason(Number(e.target.value))}
                                            className="min-w-0 flex-1 rounded-xl border border-white/10 bg-black px-3 py-2 text-sm text-white"
                                        >
                                            {details?.seasons?.filter((s) => s.season_number > 0).map((s) => (
                                                <option key={s.id || s.season_number} value={s.season_number}>
                                                    {s.name || `Season ${s.season_number}`}
                                                </option>
                                            ))}
                                        </select>

                                        <button
                                            onClick={() => changeSeason(1)}
                                            disabled={!hasNextSeason}
                                            aria-label="Next season"
                                            className={stepButton}
                                        >
                                            <ChevronRight size={18} />
                                        </button>
                                    </div>
                                </div>

                                <div className="flex max-h-[420px] flex-col rounded-3xl border border-white/10 bg-black/80 p-4 sm:p-6 xl:max-h-[calc(100dvh-12rem)]">
                                    <h2 className="text-xl font-semibold">Episode Guide</h2>
                                    {seasonEpisodes.length === 0 ? (
                                        <p className="mt-4 text-sm text-neutral-500">Loading episodes…</p>
                                    ) : (
                                        <div ref={episodeListRef} className="scrollbar-hide mt-4 min-h-0 flex-1 space-y-3 overflow-y-auto pr-1">
                                            {seasonEpisodes.map((ep) => {
                                                const unaired = isUnaired(ep);
                                                const active = ep.episode_number === episode;
                                                return (
                                                    <button
                                                        key={ep.id || ep.episode_number}
                                                        data-active={active || undefined}
                                                        onClick={() => setEpisode(ep.episode_number)}
                                                        className={`w-full rounded-2xl border px-4 py-3 text-left transition ${
                                                            active
                                                                ? "border-red-600 bg-red-600/10"
                                                                : "border-white/10 bg-white/5 hover:bg-white/10"
                                                        } ${unaired ? "opacity-50" : ""}`}
                                                    >
                                                        <div className="flex items-center justify-between gap-2">
                                                            <span className="font-semibold">Ep {ep.episode_number}</span>
                                                            <span className="text-xs text-neutral-400 sm:text-sm">
                                                                {unaired
                                                                    ? ep.air_date
                                                                        ? `Airs ${ep.air_date}`
                                                                        : "Not aired yet"
                                                                    : ep.runtime
                                                                      ? `${ep.runtime}m`
                                                                      : "--"}
                                                            </span>
                                                        </div>
                                                        <p className="mt-2 line-clamp-2 text-sm text-neutral-400">
                                                            {ep.name || ep.overview || "No title"}
                                                        </p>
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>

                    {/* RECOMMENDATIONS */}
                    {recommendations.length > 0 && (
                        <section className="mt-10 rounded-3xl border border-white/10 bg-black/80 p-4 sm:p-6">
                            <div className="flex flex-wrap items-center justify-between gap-4">
                                <div>
                                    <h2 className="text-xl font-semibold">Recommendations</h2>
                                    <p className="text-sm text-neutral-500">More picks based on this {isMovie ? "movie" : "TV show"}.</p>
                                </div>
                                <button
                                    onClick={handleBack}
                                    className="rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm text-white hover:bg-white/10"
                                >
                                    Browse more
                                </button>
                            </div>

                            <div className="custom-scrollbar mt-6 flex snap-x snap-mandatory gap-4 overflow-x-auto pb-3">
                                {recommendations.slice(0, 12).map((item) => (
                                    <button
                                        key={item.id}
                                        onClick={() => openMedia(item.id, isMovie ? "movie" : "tv")}
                                        className="group w-[130px] shrink-0 snap-start overflow-hidden rounded-2xl border border-white/10 bg-neutral-900/70 text-left transition hover:border-red-600/50 sm:w-[170px] sm:rounded-3xl md:w-[190px]"
                                    >
                                        <div className="relative aspect-[2/3] overflow-hidden">
                                            <img
                                                src={getImageUrl(item.poster_path, "w342")}
                                                alt={item.title || item.name}
                                                loading="lazy"
                                                className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                                            />
                                        </div>

                                        <div className="p-3 sm:p-4">
                                            <h3 className="line-clamp-2 text-sm font-semibold text-white sm:text-base">
                                                {item.title || item.name}
                                            </h3>
                                            <p className="mt-1 text-xs text-neutral-500 sm:text-sm">
                                                {(item.release_date || item.first_air_date || "").split("-")[0] || "Unknown"}
                                            </p>
                                        </div>
                                    </button>
                                ))}
                            </div>
                        </section>
                    )}
                </div>
            </div>

            <style>{`
                .scrollbar-hide {
                    scrollbar-width: none;
                    -ms-overflow-style: none;
                }
                .scrollbar-hide::-webkit-scrollbar {
                    display: none;
                }
            `}</style>
        </div>
    );
}

export default WatchPage;
