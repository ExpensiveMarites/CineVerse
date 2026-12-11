import React, { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { ChevronLeft, ChevronRight, Clock, Maximize2, Minimize2, Play, Star } from "lucide-react";
import {
    EMBED_SERVERS,
    fetchMovieDetails,
    fetchSeasonDetails,
    fetchTVShowDetails,
    getImageUrl,
} from "../services/Api";
import { useMovies } from "../context/MoviesContext";
import { recordWatch } from "../hooks/useWatchHistory";
import FavoriteButton from "../components/SharedComponents/FavoriteButton";
import MoreLikeThis from "../components/ContentComponents/MoreLikeThis";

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
        return <div className="min-h-screen bg-transparent text-white flex items-center justify-center">Invalid content.</div>;
    }

    if (loading) {
        return <div className="min-h-screen bg-transparent text-white flex items-center justify-center">Loading content...</div>;
    }

    if (error || !details) {
        return (
            <div className="min-h-screen bg-transparent text-white flex items-center justify-center">
                <div className="text-center max-w-lg px-4">
                    <p className="text-lg font-semibold">{error || "Failed to load watch content."}</p>
                    <button
                        onClick={handleBack}
                        className="mt-6 bg-red-600 hover:bg-red-700 px-5 py-3 rounded-full text-neutral-950"
                    >
                        Go Back
                    </button>
                </div>
            </div>
        );
    }

    const stepButton =
        "inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/5 text-white transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-30";

    const runtime = isMovie
        ? details?.runtime
        : currentEpisodeData?.runtime || details?.episode_run_time?.[0];
    const rating = details?.vote_average ? details.vote_average.toFixed(1) : null;
    const backdrop = details?.backdrop_path || details?.poster_path;
    const pill = (active) =>
        `whitespace-nowrap rounded-full border px-3.5 py-1.5 text-sm transition ${
            active ? "border-brand-red bg-brand-red font-medium text-neutral-950" : "border-white/10 bg-white/5 text-neutral-300 hover:border-white/30 hover:text-white"
        }`;

    return (
        <div className="relative min-h-screen overflow-x-hidden bg-transparent pb-14 text-white">
            {/* Ambient backdrop: blurred still of this title behind the player */}
            {backdrop && (
                <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[80vh] overflow-hidden">
                    <img src={getImageUrl(backdrop, "w1280")} alt="" className="h-full w-full scale-110 object-cover opacity-25 blur-3xl" />
                    <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-transparent to-[#061316]" />
                </div>
            )}

            <div className="relative mx-auto w-full max-w-screen-2xl px-3 pt-20 sm:px-6 sm:pt-24 lg:px-8 xl:px-10">
                {/* Breadcrumb row */}
                <div className="mb-4 flex items-center justify-between gap-3">
                    <button
                        onClick={handleBack}
                        className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-black/30 px-3.5 py-1.5 text-sm text-neutral-200 backdrop-blur transition hover:border-white/30 hover:text-white"
                    >
                        <ChevronLeft size={16} /> Back
                    </button>
                    {!isMovie && (
                        <p className="truncate text-sm text-neutral-400">
                            Season {season} · Episode {episode}
                            {currentEpisodeData?.name && <span className="hidden sm:inline"> · {currentEpisodeData.name}</span>}
                        </p>
                    )}
                </div>

                <div className={`grid items-start gap-6 ${isMovie ? "grid-cols-1" : "xl:grid-cols-[minmax(0,1fr)_380px]"}`}>
                    {/* LEFT: player + info */}
                    <div className="min-w-0 space-y-5">
                        {/* PLAYER */}
                        <div className="overflow-hidden rounded-2xl border border-white/10 bg-black shadow-[0_30px_80px_-20px_rgba(0,0,0,0.9)] ring-1 ring-[#E2A93B]/10">
                            <div className={playerExpanded ? "aspect-video w-full bg-black" : "hidden"} />
                            <div className={`group w-full bg-black ${playerExpanded ? "fixed inset-0 z-[1000] h-dvh" : "relative aspect-video"}`}>
                                <iframe
                                    key={`${mediaType}-${mediaId}-${serverId}-${season}-${episode}`}
                                    src={embedUrl}
                                    title="Watch player"
                                    className="h-full w-full border-0"
                                    allowFullScreen
                                    allow="autoplay; fullscreen; encrypted-media; picture-in-picture"
                                    referrerPolicy="origin"
                                    onLoad={() => {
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

                            {/* Control strip under the player */}
                            <div className="flex flex-col gap-3 border-t border-white/10 bg-[#0A1C1F]/80 px-3 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-4">
                                <div className="flex min-w-0 items-center gap-2">
                                    <span className="shrink-0 text-xs uppercase tracking-[0.2em] text-neutral-500">Server</span>
                                    <div className="scrollbar-hide flex gap-1.5 overflow-x-auto">
                                        {EMBED_SERVERS.map((server) => (
                                            <button key={server.id} onClick={() => setServerId(server.id)} className={pill(server.id === serverId)}>
                                                {server.name}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                                {hasEpisodeControls ? (
                                    <div className="flex shrink-0 items-center gap-2">
                                        <button onClick={() => changeEpisode(-1)} disabled={!canGoPrev} className={`${stepButton} w-auto gap-1 px-3 text-sm`}>
                                            <ChevronLeft size={16} /> Prev
                                        </button>
                                        <button
                                            onClick={() => changeEpisode(1)}
                                            disabled={!canGoNext}
                                            className="inline-flex h-10 items-center gap-1 rounded-xl bg-brand-red px-4 text-sm font-semibold text-neutral-950 transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-30"
                                        >
                                            Next episode <ChevronRight size={16} />
                                        </button>
                                    </div>
                                ) : (
                                    <p className="text-xs text-neutral-500">Not playing? Try another server.</p>
                                )}
                            </div>
                        </div>

                        {/* INFO */}
                        <div className="flex gap-4 rounded-2xl border border-white/10 bg-black/40 p-4 backdrop-blur sm:gap-6 sm:p-6">
                            {details?.poster_path && (
                                <img
                                    src={getImageUrl(details.poster_path, "w342")}
                                    alt={title}
                                    className="hidden w-32 shrink-0 self-start rounded-xl border border-white/10 object-cover shadow-lg sm:block lg:w-40"
                                />
                            )}
                            <div className="min-w-0 flex-1">
                                <div className="flex items-start justify-between gap-3">
                                    <h1 className="font-display text-2xl font-semibold leading-tight tracking-wide sm:text-4xl">{title}</h1>
                                    <FavoriteButton item={details} type={isMovie ? "movie" : "tv"} variant="icon" />
                                </div>
                                {!isMovie && currentEpisodeData?.name && (
                                    <p className="mt-1 text-sm text-[#F2C35A]">
                                        S{season} · E{episode} — {currentEpisodeData.name}
                                    </p>
                                )}
                                <div className="mt-3 flex flex-wrap items-center gap-2 text-xs sm:text-sm">
                                    {rating && (
                                        <span className="flex items-center gap-1 rounded-full bg-white/5 px-2.5 py-1">
                                            <Star size={13} className="text-yellow-400" fill="currentColor" /> {rating}
                                        </span>
                                    )}
                                    {year && <span className="rounded-full bg-white/5 px-2.5 py-1 text-neutral-300">{year}</span>}
                                    {runtime ? (
                                        <span className="flex items-center gap-1 rounded-full bg-white/5 px-2.5 py-1 text-neutral-300">
                                            <Clock size={13} /> {Math.floor(runtime / 60) ? `${Math.floor(runtime / 60)}h ` : ""}
                                            {runtime % 60}m
                                        </span>
                                    ) : null}
                                    {!isMovie && details?.number_of_seasons ? (
                                        <span className="rounded-full bg-white/5 px-2.5 py-1 text-neutral-300">
                                            {details.number_of_seasons} season{details.number_of_seasons > 1 ? "s" : ""}
                                        </span>
                                    ) : null}
                                    {details?.genres?.slice(0, 3).map((g) => (
                                        <span key={g.id} className="rounded-full border border-white/10 px-2.5 py-1 text-neutral-300">
                                            {g.name}
                                        </span>
                                    ))}
                                </div>
                                <p className="mt-4 text-sm leading-relaxed text-neutral-300 sm:text-base">
                                    {currentEpisodeData?.overview || details?.overview || "No description available."}
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* RIGHT (TV): seasons + episodes with pictures */}
                    {!isMovie && (
                        <aside className="flex min-w-0 flex-col rounded-2xl border border-white/10 bg-black/40 backdrop-blur xl:sticky xl:top-24 xl:max-h-[calc(100dvh-7rem)]">
                            <div className="border-b border-white/10 p-4">
                                <div className="flex items-center justify-between gap-2">
                                    <h2 className="font-display text-lg font-semibold tracking-wide">Episodes</h2>
                                    <span className="text-xs text-neutral-500">{seasonEpisodes.length || ""} episodes</span>
                                </div>
                                <div className="scrollbar-hide mt-3 flex gap-1.5 overflow-x-auto">
                                    {details?.seasons
                                        ?.filter((s) => s.season_number > 0)
                                        .map((s) => (
                                            <button key={s.id || s.season_number} onClick={() => selectSeason(s.season_number)} className={pill(s.season_number === season)}>
                                                {s.season_number > 0 && /^Season \d+$/.test(s.name || "") ? `S${s.season_number}` : s.name || `S${s.season_number}`}
                                            </button>
                                        ))}
                                </div>
                            </div>

                            {seasonEpisodes.length === 0 ? (
                                <p className="p-4 text-sm text-neutral-500">Loading episodes…</p>
                            ) : (
                                <div ref={episodeListRef} className="scrollbar-hide max-h-[460px] min-h-0 flex-1 space-y-2 overflow-y-auto p-3 xl:max-h-none">
                                    {seasonEpisodes.map((ep) => {
                                        const unaired = isUnaired(ep);
                                        const active = ep.episode_number === episode;
                                        return (
                                            <button
                                                key={ep.id || ep.episode_number}
                                                data-active={active || undefined}
                                                onClick={() => setEpisode(ep.episode_number)}
                                                className={`flex w-full gap-3 rounded-xl border p-2 text-left transition ${
                                                    active ? "border-brand-red bg-brand-red/10" : "border-transparent hover:bg-white/5"
                                                } ${unaired ? "opacity-50" : ""}`}
                                            >
                                                <div className="relative aspect-video w-28 shrink-0 overflow-hidden rounded-lg bg-white/5">
                                                    {ep.still_path && (
                                                        <img src={getImageUrl(ep.still_path, "w300")} alt="" loading="lazy" className="h-full w-full object-cover" />
                                                    )}
                                                    {active && (
                                                        <span className="absolute inset-0 flex items-center justify-center bg-black/50">
                                                            <Play size={18} className="text-[#F2C35A]" fill="currentColor" />
                                                        </span>
                                                    )}
                                                </div>
                                                <div className="min-w-0 flex-1">
                                                    <p className="text-xs text-neutral-500">
                                                        Episode {ep.episode_number}
                                                        {" · "}
                                                        {unaired ? (ep.air_date ? `Airs ${ep.air_date}` : "Not aired yet") : ep.runtime ? `${ep.runtime}m` : ""}
                                                    </p>
                                                    <p className={`mt-0.5 line-clamp-2 text-sm font-medium ${active ? "text-white" : "text-neutral-200"}`}>
                                                        {ep.name || "Untitled"}
                                                    </p>
                                                </div>
                                            </button>
                                        );
                                    })}
                                </div>
                            )}
                        </aside>
                    )}
                </div>

                {/* MORE LIKE THIS */}
                {details && (
                    <div className="mt-8 overflow-hidden rounded-2xl border border-white/10 bg-black/40 backdrop-blur [&>section]:border-t-0">
                        <MoreLikeThis media={details} type={isMovie ? "movie" : "tv"} />
                    </div>
                )}
            </div>
        </div>
    );
}

export default WatchPage;
