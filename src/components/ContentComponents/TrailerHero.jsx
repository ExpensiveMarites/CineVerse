import { useEffect, useRef, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";
import { getImageUrl } from "../../services/Api";

// Load the YouTube player script once and share the promise.
let ytReady;
function loadYouTube() {
    if (window.YT?.Player) return Promise.resolve(window.YT);
    if (!ytReady) {
        ytReady = new Promise((resolve) => {
            const prev = window.onYouTubeIframeAPIReady;
            window.onYouTubeIframeAPIReady = () => {
                prev?.();
                resolve(window.YT);
            };
            const tag = document.createElement("script");
            tag.src = "https://www.youtube.com/iframe_api";
            document.head.appendChild(tag);
        });
    }
    return ytReady;
}

// Best YouTube clip: official trailer > trailer > official teaser > teaser.
function pickTrailer(videos = []) {
    const yt = videos.filter((v) => v.site === "YouTube" && v.key);
    const score = (v) => (v.type === "Trailer" ? 2 : 0) + (v.official ? 1 : 0);
    return [...yt].sort((a, b) => score(b) - score(a))[0] || null;
}

// Top of the info popup: shows the backdrop right away, then fades the muted
// trailer in once it is actually playing. If YouTube refuses the video
// (embedding disabled, removed, region-blocked) the backdrop simply stays.
function TrailerHero({ media, videos, videosLoading }) {
    const hostRef = useRef(null);
    const playerRef = useRef(null);
    const [playing, setPlaying] = useState(false);
    const [muted, setMuted] = useState(true);

    const trailer = pickTrailer(videos);
    const key = trailer?.key;

    useEffect(() => {
        setPlaying(false);
        setMuted(true);
        if (!key || !hostRef.current) return;

        let cancelled = false;
        // YouTube replaces the node it is given, so give it a fresh child.
        const mount = document.createElement("div");
        mount.className = "h-full w-full";
        hostRef.current.appendChild(mount);

        loadYouTube().then((YT) => {
            if (cancelled) return;
            playerRef.current = new YT.Player(mount, {
                videoId: key,
                host: "https://www.youtube-nocookie.com",
                playerVars: {
                    autoplay: 1,
                    mute: 1,
                    controls: 0,
                    rel: 0,
                    playsinline: 1,
                    fs: 0,
                    iv_load_policy: 3,
                    disablekb: 1,
                    loop: 1,
                    playlist: key,
                    origin: window.location.origin,
                },
                events: {
                    onReady: (e) => {
                        e.target.mute();
                        e.target.playVideo();
                    },
                    onStateChange: (e) => {
                        if (e.data === YT.PlayerState.PLAYING) setPlaying(true);
                        if (e.data === YT.PlayerState.ENDED) {
                            e.target.seekTo(0);
                            e.target.playVideo();
                        }
                    },
                    onError: () => setPlaying(false),
                },
            });
        });

        return () => {
            cancelled = true;
            try {
                playerRef.current?.destroy();
            } catch {
                /* already gone */
            }
            playerRef.current = null;
            if (hostRef.current) hostRef.current.innerHTML = "";
        };
    }, [key]);

    const toggleSound = () => {
        const p = playerRef.current;
        if (!p) return;
        if (muted) {
            p.unMute();
            p.setVolume?.(80);
        } else p.mute();
        setMuted(!muted);
    };

    const backdrop = media?.backdrop_path || media?.poster_path;

    return (
        <div className="relative h-[45vh] w-full overflow-hidden bg-black md:h-[55vh]">
            {backdrop && (
                <img
                    src={getImageUrl(backdrop, "w1280")}
                    alt=""
                    className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ${playing ? "opacity-0" : "opacity-100"}`}
                />
            )}

            {/* Player is oversized and centred so YouTube's own title bar is cropped off */}
            <div
                ref={hostRef}
                aria-hidden={!playing}
                className={`pointer-events-none absolute left-1/2 top-1/2 aspect-video w-[150%] -translate-x-1/2 -translate-y-1/2 transition-opacity duration-700 md:w-[125%] ${
                    playing ? "opacity-100" : "opacity-0"
                }`}
            />

            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black via-black/30 to-transparent" />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-black/50 to-transparent" />

            {(videosLoading || (key && !playing)) && (
                <div className="absolute bottom-10 left-6 flex items-center gap-2 text-xs text-white/60">
                    <span className="h-3 w-3 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                    Loading trailer…
                </div>
            )}

            {playing && (
                <button
                    onClick={toggleSound}
                    className="absolute bottom-10 right-6 flex items-center gap-2 rounded-full border border-white/15 bg-black/60 px-4 py-2 text-sm text-white backdrop-blur-md transition hover:bg-black/80"
                >
                    {muted ? <Volume2 size={16} /> : <VolumeX size={16} />}
                    {muted ? "Unmute" : "Mute"}
                </button>
            )}
        </div>
    );
}

export default TrailerHero;
