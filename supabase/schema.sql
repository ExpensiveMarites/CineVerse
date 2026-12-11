-- CineVerse database setup.
-- Run once in Supabase: SQL Editor > New query > paste this > Run.
-- Safe to run again; it won't duplicate anything.

-- Favorites: one row per title a person saved.
create table if not exists public.favorites (
    user_id        uuid        not null references auth.users (id) on delete cascade,
    media_id       integer     not null,
    media_type     text        not null check (media_type in ('movie', 'tv')),
    title          text        not null,
    poster_path    text,
    vote_average   real        default 0,
    release_date   text,
    first_air_date text,
    created_at     timestamptz not null default now(),
    primary key (user_id, media_type, media_id)
);

-- Continue watching: last title/episode each person played.
create table if not exists public.watch_history (
    user_id       uuid        not null references auth.users (id) on delete cascade,
    media_id      integer     not null,
    media_type    text        not null check (media_type in ('movie', 'tv')),
    title         text        not null,
    poster_path   text,
    backdrop_path text,
    season        integer,
    episode       integer,
    episode_name  text        default '',
    updated_at    timestamptz not null default now(),
    primary key (user_id, media_type, media_id)
);

-- Row level security: each person can only see and change their own rows.
-- This is what makes it safe for the anon key to be public.
alter table public.favorites enable row level security;
alter table public.watch_history enable row level security;

drop policy if exists "Own favorites" on public.favorites;
create policy "Own favorites" on public.favorites
    for all to authenticated
    using ((select auth.uid()) = user_id)
    with check ((select auth.uid()) = user_id);

drop policy if exists "Own history" on public.watch_history;
create policy "Own history" on public.watch_history
    for all to authenticated
    using ((select auth.uid()) = user_id)
    with check ((select auth.uid()) = user_id);

-- Let signed-in users use these tables (the policies above still limit them
-- to their own rows). Visitors who aren't signed in get no access at all.
grant select, insert, update, delete on public.favorites to authenticated;
grant select, insert, update, delete on public.watch_history to authenticated;
revoke all on public.favorites from anon;
revoke all on public.watch_history from anon;
