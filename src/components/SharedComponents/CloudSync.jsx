import { useEffect, useRef } from "react";
import { supabase } from "../../lib/supabase";
import { useAuth } from "../../context/AuthContext";
import { useMovies } from "../../context/MoviesContext";
import { getHistory, replaceHistory, subscribeHistory } from "../../hooks/useWatchHistory";

// Keeps Favorites and Continue watching in sync with the signed-in account.
//  - On sign-in: merges what was saved in this browser with the account.
//  - While signed in: every add/remove is saved to the account.
//  - On sign-out: clears this browser's copy so the next person on a
//    shared computer doesn't see it (it's still in the account).
// Renders nothing.

const favKey = (f) => `${f.mediaType}-${f.id}`;
const histKey = (h) => `${h.type}-${h.id}`;

const favToRow = (userId, f, index) => ({
    user_id: userId,
    media_id: f.id,
    media_type: f.mediaType,
    title: f.title || f.name || "Untitled",
    poster_path: f.poster_path,
    vote_average: f.vote_average || 0,
    release_date: f.release_date,
    first_air_date: f.first_air_date,
    // Keep the original order for items added before signing in.
    created_at: f.addedAt ? new Date(f.addedAt).toISOString() : new Date(Date.now() - 1000 + index).toISOString(),
});
const rowToFav = (r) => ({
    id: r.media_id,
    mediaType: r.media_type,
    title: r.title,
    poster_path: r.poster_path,
    vote_average: r.vote_average,
    release_date: r.release_date,
    first_air_date: r.first_air_date,
});
const histToRow = (userId, h) => ({
    user_id: userId,
    media_id: h.id,
    media_type: h.type,
    title: h.title,
    poster_path: h.poster_path,
    backdrop_path: h.backdrop_path,
    season: h.season,
    episode: h.episode,
    episode_name: h.episodeName || "",
    updated_at: new Date(h.updatedAt).toISOString(),
});
const rowToHist = (r) => ({
    id: r.media_id,
    type: r.media_type,
    title: r.title,
    poster_path: r.poster_path,
    backdrop_path: r.backdrop_path,
    season: r.season,
    episode: r.episode,
    episodeName: r.episode_name,
    updatedAt: new Date(r.updated_at).getTime(),
});

function CloudSync() {
    const { user } = useAuth();
    const { favorites, replaceFavorites } = useMovies();
    const userId = user?.id;

    const ready = useRef(false); // true once the sign-in merge is done
    const favSnapshot = useRef(new Map());
    const histSnapshot = useRef(new Map());
    const previousUser = useRef(undefined);

    // 1) Sign-in merge / sign-out cleanup.
    useEffect(() => {
        if (!supabase) return;
        const before = previousUser.current;
        previousUser.current = userId ?? null;
        ready.current = false;

        if (!userId) {
            if (before) {
                // Signed out: clear this browser's copy.
                favSnapshot.current = new Map();
                histSnapshot.current = new Map();
                replaceFavorites([]);
                replaceHistory([]);
            }
            return;
        }

        let cancelled = false;
        (async () => {
            const [favRes, histRes] = await Promise.all([
                supabase.from("favorites").select("*").order("created_at", { ascending: true }),
                supabase.from("watch_history").select("*").order("updated_at", { ascending: false }),
            ]);
            if (cancelled) return;
            if (favRes.error || histRes.error) {
                console.error("Couldn't load your account data", favRes.error || histRes.error);
                return;
            }

            // Favorites: account items first, then anything only saved in this browser.
            const cloudFavs = favRes.data.map(rowToFav);
            const cloudKeys = new Set(cloudFavs.map(favKey));
            const localOnly = favorites.filter((f) => !cloudKeys.has(favKey(f)));
            if (localOnly.length) {
                await supabase.from("favorites").upsert(localOnly.map((f, i) => favToRow(userId, f, i)));
            }
            const mergedFavs = [...cloudFavs, ...localOnly];

            // History: keep the most recent entry for each title.
            const byKey = new Map(histRes.data.map((r) => [histKey(rowToHist(r)), rowToHist(r)]));
            const newerLocal = getHistory().filter((h) => !byKey.has(histKey(h)) || byKey.get(histKey(h)).updatedAt < h.updatedAt);
            newerLocal.forEach((h) => byKey.set(histKey(h), h));
            if (newerLocal.length) {
                await supabase.from("watch_history").upsert(newerLocal.map((h) => histToRow(userId, h)));
            }
            const mergedHist = [...byKey.values()].sort((a, b) => b.updatedAt - a.updatedAt);

            if (cancelled) return;
            favSnapshot.current = new Map(mergedFavs.map((f) => [favKey(f), f]));
            histSnapshot.current = new Map(mergedHist.map((h) => [histKey(h), h.updatedAt]));
            replaceFavorites(mergedFavs);
            replaceHistory(mergedHist);
            ready.current = true;
        })();

        return () => {
            cancelled = true;
        };
        // Only re-run when the signed-in person changes.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [userId]);

    // 2) Save Favorites changes.
    useEffect(() => {
        if (!supabase || !userId || !ready.current) return;
        const current = new Map(favorites.map((f) => [favKey(f), f]));
        const added = [...current.entries()].filter(([k]) => !favSnapshot.current.has(k)).map(([, f]) => f);
        const removed = [...favSnapshot.current.values()].filter((f) => !current.has(favKey(f)));
        favSnapshot.current = current;

        if (added.length) {
            supabase
                .from("favorites")
                .upsert(added.map((f) => ({ ...favToRow(userId, f, 0), created_at: new Date().toISOString() })))
                .then(({ error }) => error && console.error("Couldn't save favorite", error));
        }
        removed.forEach((f) => {
            supabase
                .from("favorites")
                .delete()
                .match({ user_id: userId, media_id: f.id, media_type: f.mediaType })
                .then(({ error }) => error && console.error("Couldn't remove favorite", error));
        });
    }, [favorites, userId]);

    // 3) Save Continue watching changes.
    useEffect(() => {
        if (!supabase || !userId) return;
        return subscribeHistory(() => {
            if (!ready.current) return;
            const items = getHistory();
            const current = new Map(items.map((h) => [histKey(h), h]));
            const changed = items.filter((h) => histSnapshot.current.get(histKey(h)) !== h.updatedAt);
            const removed = [...histSnapshot.current.keys()].filter((k) => !current.has(k));
            histSnapshot.current = new Map(items.map((h) => [histKey(h), h.updatedAt]));

            if (changed.length) {
                supabase
                    .from("watch_history")
                    .upsert(changed.map((h) => histToRow(userId, h)))
                    .then(({ error }) => error && console.error("Couldn't save progress", error));
            }
            removed.forEach((k) => {
                const [type, id] = k.split("-");
                supabase
                    .from("watch_history")
                    .delete()
                    .match({ user_id: userId, media_id: Number(id), media_type: type })
                    .then(({ error }) => error && console.error("Couldn't remove from history", error));
            });
        });
    }, [userId]);

    return null;
}

export default CloudSync;
