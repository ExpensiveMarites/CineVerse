# Keys and security

## Environment variables
Real values go in `.env.local` on your computer (never committed; `.gitignore`
blocks every `.env*` file except `.env.example`) and in
**Vercel → Settings → Environment Variables** for the live site.

| Variable | Where it's used | Secret? |
|---|---|---|
| `TMDB_API_KEY` | Server only (`api/tmdb.js`, dev proxy in `vite.config.js`) | **Yes.** Never add a `VITE_` prefix: that would put it into the website's code. |
| `VITE_SUPABASE_URL` | Browser | No, it's designed to be public |
| `VITE_SUPABASE_ANON_KEY` | Browser | No, it's designed to be public; row level security protects the data |

Never use the Supabase `service_role` key anywhere in this project.

## How the TMDB key stays hidden
The browser calls `/api/tmdb/...`. On Vercel, `api/tmdb.js` adds the key and
forwards the request to TMDB; locally, the Vite dev server does the same.
The proxy only allows the TMDB endpoints the site uses and only GET requests,
so nobody can use it for anything else.

## Other protections
- `vercel.json` sends security headers (no MIME sniffing, no framing of the
  site by other sites, no camera/mic/location access).
- `supabase/schema.sql` turns on row level security: each user can only read
  and change their own Favorites and history.
