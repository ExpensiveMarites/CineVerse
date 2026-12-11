import { useEffect, useState } from "react";
import { fetchDiscover } from "../services/Api";

// Picks a backdrop image and a title count for each genre tile.
// Results are cached for the session so tiles don't refetch.
const cache = new Map(); // key `${type}-${genreId}` -> { backdrop, total }

export function useGenreCovers(type, genreList) {
    const [, force] = useState(0);
    const ids = genreList.map((g) => g.id).join(",");

    useEffect(() => {
        let cancelled = false;
        const missing = genreList.filter((g) => !cache.has(`${type}-${g.id}`));
        if (missing.length === 0) return;

        Promise.all(
            missing.map(async (g) => {
                const { results, totalResults } = await fetchDiscover(type, { genreId: g.id });
                const pick = results.find((r) => r.backdrop_path) || {};
                cache.set(`${type}-${g.id}`, { backdrop: pick.backdrop_path || null, total: totalResults });
            })
        ).then(() => {
            if (!cancelled) force((n) => n + 1);
        });

        return () => {
            cancelled = true;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [type, ids]);

    return (genreId) => cache.get(`${type}-${genreId}`) || null;
}
