import { useSyncExternalStore } from "react";

// Watch history saved in this browser (no account needed).
// One entry per title; TV entries remember the last season/episode played.
const KEY = "cineverse:history";
const MAX_ITEMS = 30;
const listeners = new Set();
const EMPTY = [];

let cache = null;

const read = () => {
    if (cache) return cache;
    try {
        const parsed = JSON.parse(localStorage.getItem(KEY) || "[]");
        cache = Array.isArray(parsed) ? parsed : EMPTY;
    } catch {
        cache = EMPTY;
    }
    return cache;
};

const write = (items) => {
    cache = items;
    try {
        localStorage.setItem(KEY, JSON.stringify(items));
    } catch {
        // storage full or blocked; keep the in-memory copy
    }
    listeners.forEach((listener) => listener());
};

const subscribe = (listener) => {
    listeners.add(listener);
    const onStorage = (event) => {
        if (event.key === KEY) {
            cache = null;
            listener();
        }
    };
    window.addEventListener("storage", onStorage);
    return () => {
        listeners.delete(listener);
        window.removeEventListener("storage", onStorage);
    };
};

export const recordWatch = ({ id, type, title, poster_path, backdrop_path, season = null, episode = null, episodeName = "" }) => {
    if (!id || (type !== "movie" && type !== "tv")) return;
    const entry = { id, type, title, poster_path, backdrop_path, season, episode, episodeName, updatedAt: Date.now() };
    const rest = read().filter((item) => !(item.id === id && item.type === type));
    write([entry, ...rest].slice(0, MAX_ITEMS));
};

export const removeFromHistory = (id, type) => {
    write(read().filter((item) => !(item.id === id && item.type === type)));
};

export const clearHistory = () => write([]);

export const getWatchUrl = (item) =>
    item.type === "tv"
        ? `/watch/tv/${item.id}?season=${item.season || 1}&episode=${item.episode || 1}`
        : `/watch/movie/${item.id}`;

export function useWatchHistory(type) {
    const items = useSyncExternalStore(subscribe, read, () => EMPTY);
    return type ? items.filter((item) => item.type === type) : items;
}

// Used by cloud sync.
export const getHistory = () => read();
export const replaceHistory = (items) => write(items.slice(0, MAX_ITEMS));
export const subscribeHistory = (listener) => subscribe(listener);
