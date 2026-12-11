# Turning on sign-in (Supabase)

Sign-in is built in but stays hidden until these steps are done. Until then,
CineVerse works as before, with Favorites and Continue watching saved in the browser.

## 1. Create the project
1. Sign up at [supabase.com](https://supabase.com) (free) and click **New project**.
2. Pick a name (e.g. `cineverse`), a database password (save it somewhere safe) and the region closest to you.

## 2. Create the tables
1. In the project, open **SQL Editor → New query**.
2. Paste everything from [`supabase/schema.sql`](supabase/schema.sql) and click **Run**.

## 3. Add the keys
In **Project Settings → API**, copy the **Project URL** and the **anon public** key.
Never use the `service_role` key in this app.

- **On your computer:** copy `.env.example` to `.env.local` and paste the two values. Restart `npm run dev`.
- **On Vercel:** Project → **Settings → Environment Variables**, add `VITE_SUPABASE_URL` and
  `VITE_SUPABASE_ANON_KEY`, then **redeploy**.

## 4. Allow your site's address
In **Authentication → URL Configuration**:
- **Site URL:** `https://cine-verse-ebon.vercel.app`
- **Redirect URLs:** add `https://cine-verse-ebon.vercel.app/**` and `http://localhost:5173/**`

Email sign-in links work after this step.

## 5. Google sign-in (optional)
1. In [Google Cloud Console](https://console.cloud.google.com/apis/credentials), create an
   **OAuth client ID** of type **Web application**.
2. Under **Authorized redirect URIs**, add the callback URL shown in Supabase at
   **Authentication → Sign In / Providers → Google** (it looks like
   `https://<your-project-id>.supabase.co/auth/v1/callback`).
3. Paste the Google **Client ID** and **Client secret** into that Supabase Google page and turn it on.

## How it works
- People who don't sign in keep using the site as before.
- When someone signs in, what they saved in the browser is merged into their account.
- Signing out clears that browser's copy; it's still in the account.
- Row level security (in `schema.sql`) means each person can only read and change their own rows,
  which is why the anon key is safe to ship in the website.
