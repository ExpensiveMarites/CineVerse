// Vercel serverless function: forwards /api/tmdb/<path> to TMDB and adds the
// API key on the server, so the key is never sent to the browser.
// Set TMDB_API_KEY in Vercel > Settings > Environment Variables.

const TMDB = "https://api.themoviedb.org/3";

// Only the TMDB endpoints the site uses, so this can't be used as an open proxy.
const ALLOWED = /^\/(trending\/(movie|tv|all)\/(day|week)|(movie|tv)\/(popular|top_rated|\d+(\/(videos|recommendations|season\/\d+))?)|genre\/(movie|tv)\/list|discover\/(movie|tv)|search\/(movie|tv|multi))$/;

export default async function handler(req, res) {
    if (req.method !== "GET") {
        res.setHeader("Allow", "GET");
        return res.status(405).json({ error: "Method not allowed" });
    }

    const key = process.env.TMDB_API_KEY;
    if (!key) return res.status(500).json({ error: "TMDB_API_KEY is not set" });

    const url = new URL(req.url, "http://localhost");
    // vercel.json rewrites /api/tmdb/<path> to /api/tmdb?__path=<path>
    const rewritten = url.searchParams.get("__path");
    url.searchParams.delete("__path");
    const path = rewritten != null ? `/${rewritten.replace(/^\/+/, "")}` : url.pathname.replace(/^\/api\/tmdb/, "");
    if (!ALLOWED.test(path)) return res.status(404).json({ error: "Not found" });

    url.searchParams.delete("api_key");
    url.searchParams.set("api_key", key);

    try {
        const upstream = await fetch(`${TMDB}${path}?${url.searchParams}`);
        const body = await upstream.text();
        res.setHeader("Content-Type", "application/json; charset=utf-8");
        // Let Vercel's CDN cache responses: faster pages, fewer TMDB calls.
        if (upstream.ok) res.setHeader("Cache-Control", "public, s-maxage=3600, stale-while-revalidate=86400");
        return res.status(upstream.status).send(body);
    } catch {
        return res.status(502).json({ error: "TMDB is unreachable" });
    }
}
