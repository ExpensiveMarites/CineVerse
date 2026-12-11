import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, Heart, Menu, Search, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { useMovies } from "../../context/MoviesContext";
import SearchOverlay from "./SearchOverlay";
import AccountButton, { Avatar } from "./AccountButton";
import { useAuth } from "../../context/AuthContext";

const isTyping = (el) =>
  el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.tagName === "SELECT" || el.isContentEditable);

function Navbar() {
  const { genres, tvGenres, favorites } = useMovies();
  const auth = useAuth();
  const [isScrolled, setIsScrolled] = useState(false);
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 50);
    handleScroll();
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Close menus when the page changes.
  useEffect(() => {
    setShowMobileMenu(false);
  }, [location.pathname, location.search]);

  // "/" or Ctrl+K / Cmd+K opens search from anywhere.
  useEffect(() => {
    const onKey = (e) => {
      if ((e.key === "k" && (e.ctrlKey || e.metaKey)) || (e.key === "/" && !isTyping(document.activeElement))) {
        e.preventDefault();
        setShowSearch(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const isMoviesHome = location.pathname === "/";
  const link = ({ isActive }) =>
    `relative py-1 transition hover:text-white ${isActive ? "text-white after:absolute after:-bottom-1 after:left-0 after:h-0.5 after:w-full after:rounded-full after:bg-brand-red" : "text-neutral-300"}`;

  return (
    <>
      <motion.nav
        initial={{ y: -100 }}
        animate={{ y: 0 }}
        className={`fixed top-0 z-50 w-full transition-all duration-500 ${isScrolled || showMobileMenu ? "glass py-3" : "bg-gradient-to-b from-black/80 to-transparent py-4 sm:py-5"}`}
      >
        <div className="mx-auto flex max-w-screen-2xl items-center justify-between gap-4 px-4 sm:px-8">
          {/* LEFT */}
          <div className="flex min-w-0 items-center gap-5 lg:gap-10">
            <Link to="/" className="whitespace-nowrap text-2xl font-display font-bold tracking-wide lg:text-3xl">
              <span className="gold-text">CINE</span>
              <span className="text-white">VERSE</span>
            </Link>

            <div className="hidden items-center gap-4 whitespace-nowrap text-sm font-medium md:flex lg:gap-7">
              <NavLink to="/" end className={() => link({ isActive: isMoviesHome })}>
                Movies
              </NavLink>
              <NavLink to="/tv-show" className={link}>
                TV shows
              </NavLink>

              {/* GENRES: hover menu on desktop, plain link on tablets */}
              <div className="group relative">
                <NavLink
                  to="/genres"
                  className={({ isActive }) =>
                    `${link({ isActive: isActive || location.pathname.startsWith("/genre/") })} flex items-center gap-1`
                  }
                >
                  Genres <ChevronDown size={14} className="hidden transition group-hover:rotate-180 lg:block" />
                </NavLink>
                <div className="invisible absolute left-0 top-full z-50 hidden w-[520px] translate-y-2 pt-3 opacity-0 transition-all duration-200 group-hover:visible group-hover:translate-y-0 group-hover:opacity-100 lg:block">
                  <div className="grid grid-cols-2 gap-6 rounded-2xl border border-white/10 bg-neutral-950/95 p-5 shadow-2xl backdrop-blur">
                    {[
                      { label: "Movie genres", list: genres, type: "movie" },
                      { label: "TV genres", list: tvGenres, type: "tv" },
                    ].map((col) => (
                      <div key={col.type}>
                        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-brand-red">{col.label}</p>
                        <div className="grid grid-cols-2 gap-x-2">
                          {col.list.map((g) => (
                            <Link
                              key={g.id}
                              to={`/genre/${col.type}/${g.id}`}
                              className="truncate rounded-md px-2 py-1.5 text-sm text-neutral-300 transition hover:bg-white/5 hover:text-white"
                            >
                              {g.name}
                            </Link>
                          ))}
                        </div>
                      </div>
                    ))}
                    <Link
                      to="/genres"
                      className="col-span-2 rounded-lg border border-white/10 py-2 text-center text-sm text-neutral-300 transition hover:border-brand-red hover:text-white"
                    >
                      Browse all genres →
                    </Link>
                  </div>
                </div>
              </div>

              <NavLink to="/favorites" className={(state) => `${link(state)} flex items-center gap-1.5`}>
                <Heart size={15} />
                Favorites
                {favorites.length > 0 && (
                  <span className="rounded-full bg-brand-red px-1.5 text-[10px] leading-4 text-neutral-950">{favorites.length}</span>
                )}
              </NavLink>
            </div>
          </div>

          {/* RIGHT */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Search bar on laptops and up, icon on tablets and phones */}
            <button
              onClick={() => setShowSearch(true)}
              className="hidden w-60 items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-left text-sm text-neutral-400 transition hover:border-white/30 hover:bg-white/10 lg:flex xl:w-72"
            >
              <Search size={16} />
              <span className="flex-1 truncate">Search movies and TV</span>
              <kbd className="rounded border border-white/15 px-1.5 text-[11px] text-neutral-500">/</kbd>
            </button>
            <button onClick={() => setShowSearch(true)} aria-label="Search" className="p-2 text-white hover:text-brand-red lg:hidden">
              <Search size={22} />
            </button>

            <button
              onClick={() => navigate("/favorites")}
              aria-label={`Favorites (${favorites.length})`}
              className="relative p-2 text-white transition hover:text-brand-red md:hidden"
            >
              <Heart size={22} />
              {favorites.length > 0 && (
                <span className="absolute right-0 top-0 flex h-5 w-5 items-center justify-center rounded-full bg-brand-red text-[10px] text-neutral-950">
                  {favorites.length}
                </span>
              )}
            </button>

            {/* Account: in the bar from tablets up, inside the menu on phones */}
            <div className="hidden sm:block">
              <AccountButton />
            </div>

            <button
              onClick={() => setShowMobileMenu((v) => !v)}
              aria-label={showMobileMenu ? "Close menu" : "Open menu"}
              className="p-1 text-white md:hidden"
            >
              {showMobileMenu ? <X /> : <Menu />}
            </button>
          </div>
        </div>

        {/* MOBILE MENU */}
        <AnimatePresence>
          {showMobileMenu && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden md:hidden"
            >
              <div className="space-y-1 px-4 pb-4 pt-3">
                {[
                  { to: "/", label: "Movies" },
                  { to: "/tv-show", label: "TV shows" },
                  { to: "/genres", label: "Genres" },
                  { to: "/favorites", label: `Favorites${favorites.length ? ` (${favorites.length})` : ""}` },
                ].map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end
                    className={({ isActive }) =>
                      `block rounded-lg px-3 py-3 text-base ${isActive ? "bg-brand-red/15 text-white" : "text-neutral-300 hover:bg-white/5"}`
                    }
                  >
                    {item.label}
                  </NavLink>
                ))}

                {auth.enabled && auth.ready && (
                  <div className="mt-2 border-t border-white/10 pt-3 sm:hidden">
                    {auth.user ? (
                      <div className="flex items-center gap-3 px-3">
                        <Avatar profile={auth.profile} />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-white">{auth.profile.name}</p>
                          <p className="truncate text-xs text-neutral-400">{auth.profile.email}</p>
                        </div>
                        <button onClick={auth.signOut} className="rounded-lg border border-white/15 px-3 py-2 text-sm text-neutral-200">
                          Log out
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => {
                          setShowMobileMenu(false);
                          auth.openSignIn();
                        }}
                        className="w-full rounded-lg bg-brand-red px-3 py-3 text-base font-semibold text-neutral-950"
                      >
                        Sign up
                      </button>
                    )}
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.nav>

      <SearchOverlay open={showSearch} onClose={() => setShowSearch(false)} />
    </>
  );
}

export default Navbar;
