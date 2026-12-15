# CineVerse

A movie and TV discovery app with a luxury dark-teal and gold look. Browse what's trending, filter by genre, release date, language and length, watch trailers, and keep your Favorites and watch history synced across devices with an account.

**Live demo:** https://cine-verse-ebon.vercel.app

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-Auth_%2B_Postgres-3FCF8E?logo=supabase&logoColor=white)
![Vercel](https://img.shields.io/badge/Deployed_on-Vercel-000000?logo=vercel&logoColor=white)

---

## Screenshots

![CineVerse home page on desktop and phone](raw/home-gold.png)

| Details and trailer | Genre filters |
|:---:|:---:|
| ![Details popup](raw/movie-details-gold.png) | ![Genre page with filters](raw/genres-gold.png) |
| **TV shows** | **Watch page** |
| ![TV shows](raw/tv-shows-gold.png) | ![Watch page](raw/watch-page-gold.png) |

---

## Features

### Discover
- **Spotlight stage hero.** Trending titles stand on a curved 3D stage. The centre poster gets a gold frame and a spotlight. It auto-advances, and you can swipe, use the arrow keys or click a poster.
- **Top 10 this week**, popular and top-rated rows, and **Continue watching**.
- **Search** across movies and TV in one overlay.

### Browse by genre
- Every movie and TV genre has its own page with infinite scroll.
- **Filters:** a one-tap **New releases** button, a **Released** filter (last 30 days, 3 or 6 months, this year, by decade, by year), **language**, **movie length** and **minimum rating**, plus Popular / Newest / Top rated sorting.
- Filters live in the URL, so a filtered page can be refreshed, bookmarked or shared.

### Details and trailers
- The info popup plays the official trailer muted in the background. It shows the backdrop until the trailer actually starts, and keeps it if YouTube blocks the video.
- **More like this:** TMDB recommendations, topped up with popular titles from the same genres so the list is never short.

### Watch page
- An ambient blurred backdrop, a player you can expand to fill the browser window, and a **Next episode** button.
- For TV: season pills and an episode list with thumbnails, runtimes and air dates. Unaired episodes are marked.
- The season and episode are kept in the URL, so refresh and back keep your place.

### Accounts (optional)
- Sign in with **Google** or an **email magic link**. There are no passwords to store.
- **Favorites and watch history sync** between devices. Without an account they're saved in the browser instead.
- Signing in merges what you saved before logging in into your account.

### Design
- A dark teal and metallic gold theme, **Cinzel** display type with **Jost** body text, and gold ornament dividers.
- Responsive from a 375 px phone up to wide desktop screens.

---

## Tech stack

| Area | Tools |
|---|---|
| Front end | React 19, React Router 7, Vite 8 |
| Styling | Tailwind CSS 4 (theme tokens in `@theme`), Framer Motion, Lucide icons |
| Data | [TMDB API](https://www.themoviedb.org/documentation/api) |
| Auth and database | Supabase (Auth plus Postgres with row-level security) |
| Hosting | Vercel (static site plus one serverless function) |
| Code quality | Biome |

---

## How it's built

### The API key never reaches the browser
All TMDB calls go to `/api/tmdb/...`. A Vercel serverless function ([`api/tmdb.js`](api/tmdb.js)) adds the key on the server and forwards the request. The function:
- only allows the TMDB endpoints the app uses, and is GET-only, so it can't be used as an open proxy;
- lets Vercel's CDN cache responses for an hour, which makes pages faster and cuts API calls.

In development, Vite's proxy does the same job ([`vite.config.js`](vite.config.js)).

### Row-level security
Each user can only read and write their own rows. Anonymous access is revoked. See [`supabase/schema.sql`](supabase/schema.sql).

```sql
create policy "Own favorites" on public.favorites
    for all to authenticated
    using ((select auth.uid()) = user_id)
    with check ((select auth.uid()) = user_id);
```

### Local first, cloud when signed in
Favorites and history are written to `localStorage` straight away, so the UI never waits on the network. When you sign in, `CloudSync` merges the local data into Supabase and then keeps the two in step.

---

## Project structure

```text
CineVerse/
├── api/
│   └── tmdb.js              # serverless TMDB proxy (adds the key server-side)
├── src/
│   ├── components/
│   │   ├── HomeComponents/      # SpotlightStage, Top10Row, PosterRow, GenreTiles…
│   │   ├── ContentComponents/   # detail popups, TrailerHero, MoreLikeThis
│   │   └── SharedComponents/    # NavBar, SearchOverlay, SignInModal, CloudSync…
│   ├── context/             # MoviesContext, AuthContext
│   ├── hooks/               # useWatchHistory, useGenreCovers
│   ├── lib/supabase.js
│   ├── pages/               # home, genres, genre filters, watch, favorites, legal
│   ├── services/Api.js      # all TMDB calls
│   └── index.css            # theme tokens, gold gradients
├── supabase/schema.sql      # tables and RLS policies
├── vercel.json              # SPA rewrites and the /api/tmdb route
└── vite.config.js           # dev proxy
```

---

## Run it locally

You need Node 20 or newer, a free [TMDB API key](https://www.themoviedb.org/settings/api) and, optionally, a free [Supabase](https://supabase.com) project for accounts.

```bash
git clone https://github.com/ExpensiveMarites/CineVerse.git
cd CineVerse
npm install
cp .env.example .env.local   # then fill in the values
npm run dev                  # http://localhost:5173
```

`.env.local`:

```bash
TMDB_API_KEY=your_tmdb_key           # server-side only, never bundled
VITE_SUPABASE_URL=https://xxxx.supabase.co
VITE_SUPABASE_ANON_KEY=sb_publishable_...
```

Without the Supabase values the app still works. Sign-in is just hidden.

Full account setup, including the database and Google sign-in: [`SUPABASE_SETUP.md`](SUPABASE_SETUP.md). Security notes: [`SECURITY.md`](SECURITY.md).

### Deploy on Vercel
1. Import the repository in Vercel.
2. Add the three variables above under **Settings → Environment Variables**.
3. Deploy. `vercel.json` already routes `/api/tmdb/*` to the proxy function.

---

## Credits

- Movie and TV data and images come from [TMDB](https://www.themoviedb.org). This product uses the TMDB API but is not endorsed or certified by TMDB.
- Trailers are YouTube videos listed by TMDB.
- Playback on the watch page uses third-party embedded players. CineVerse does not host or store any video.

This is a personal portfolio project, made for learning.
