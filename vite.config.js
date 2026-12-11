import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // Reads TMDB_API_KEY from .env.local. It has no VITE_ prefix, so it is
  // used only here by the dev server and never put into the website's code.
  const env = loadEnv(mode, process.cwd(), "");

  return {
    plugins: [react(), tailwindcss()],
    server: {
      // Same job as api/tmdb.js on Vercel: add the key on the server side.
      proxy: {
        "/api/tmdb": {
          target: "https://api.themoviedb.org/3",
          changeOrigin: true,
          rewrite: (path) => {
            const url = new URL(path.replace(/^\/api\/tmdb/, ""), "http://x");
            url.searchParams.set("api_key", env.TMDB_API_KEY || "");
            return url.pathname + url.search;
          },
        },
      },
    },
  };
});
