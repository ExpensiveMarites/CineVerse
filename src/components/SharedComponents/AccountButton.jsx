import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Heart, LogOut } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useMovies } from "../../context/MoviesContext";

const initials = (name = "") =>
    name
        .split(/[\s._-]+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0].toUpperCase())
        .join("") || "?";

export function Avatar({ profile, size = 36 }) {
    const [broken, setBroken] = useState(false);
    const style = { width: size, height: size };
    if (profile?.avatar && !broken) {
        return (
            <img
                src={profile.avatar}
                alt=""
                referrerPolicy="no-referrer"
                onError={() => setBroken(true)}
                style={style}
                className="rounded-full object-cover"
            />
        );
    }
    return (
        <span style={style} className="flex items-center justify-center rounded-full bg-brand-red text-sm font-bold text-white">
            {initials(profile?.name)}
        </span>
    );
}

// "Log in / Sign up" when logged out; your picture/initials with a menu when logged in.
// Renders nothing if sign-in isn't configured, so the site still works.
function AccountButton() {
    const { enabled, ready, user, profile, openSignIn, signOut } = useAuth();
    const { favorites } = useMovies();
    const [open, setOpen] = useState(false);
    const ref = useRef(null);

    useEffect(() => {
        if (!open) return;
        const close = (e) => !ref.current?.contains(e.target) && setOpen(false);
        const onKey = (e) => e.key === "Escape" && setOpen(false);
        document.addEventListener("mousedown", close);
        window.addEventListener("keydown", onKey);
        return () => {
            document.removeEventListener("mousedown", close);
            window.removeEventListener("keydown", onKey);
        };
    }, [open]);

    if (!enabled || !ready) return null;

    if (!user) {
        return (
            <button
                onClick={openSignIn}
                className="whitespace-nowrap rounded-full bg-brand-red px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-700"
            >
                Log in / Sign up
            </button>
        );
    }

    return (
        <div ref={ref} className="relative">
            <button
                onClick={() => setOpen((v) => !v)}
                aria-label="Account menu"
                aria-expanded={open}
                className="rounded-full ring-2 ring-transparent transition hover:ring-brand-red"
            >
                <Avatar profile={profile} />
            </button>
            {open && (
                <div className="absolute right-0 top-full mt-3 w-64 overflow-hidden rounded-xl border border-white/10 bg-neutral-950 shadow-2xl">
                    <div className="flex items-center gap-3 border-b border-white/10 p-4">
                        <Avatar profile={profile} size={40} />
                        <div className="min-w-0">
                            <p className="truncate font-semibold text-white">{profile.name}</p>
                            <p className="truncate text-xs text-neutral-400">{profile.email}</p>
                        </div>
                    </div>
                    <Link
                        to="/favorites"
                        onClick={() => setOpen(false)}
                        className="flex items-center gap-3 px-4 py-3 text-sm text-neutral-200 hover:bg-white/5"
                    >
                        <Heart size={16} /> Favorites and history
                        {favorites.length > 0 && <span className="ml-auto text-xs text-neutral-500">{favorites.length}</span>}
                    </Link>
                    <button
                        onClick={() => {
                            setOpen(false);
                            signOut();
                        }}
                        className="flex w-full items-center gap-3 border-t border-white/10 px-4 py-3 text-left text-sm text-neutral-200 hover:bg-white/5"
                    >
                        <LogOut size={16} /> Log out
                    </button>
                </div>
            )}
        </div>
    );
}

export default AccountButton;
