import { createContext, useContext, useEffect, useState } from "react";
import { isAuthEnabled, supabase } from "../lib/supabase";

const AuthContext = createContext({ user: null, ready: true, enabled: false });

export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [ready, setReady] = useState(!isAuthEnabled);
    const [showSignIn, setShowSignIn] = useState(false);
    const [googleEnabled, setGoogleEnabled] = useState(false);

    // Only offer Google if it is switched on in Supabase (Authentication >
    // Sign In / Providers); otherwise the button leads to an error page.
    useEffect(() => {
        if (!isAuthEnabled) return;
        fetch(`${import.meta.env.VITE_SUPABASE_URL}/auth/v1/settings`, {
            headers: { apikey: import.meta.env.VITE_SUPABASE_ANON_KEY },
        })
            .then((r) => (r.ok ? r.json() : null))
            .then((settings) => setGoogleEnabled(Boolean(settings?.external?.google)))
            .catch(() => setGoogleEnabled(false));
    }, []);

    useEffect(() => {
        if (!supabase) return;
        supabase.auth.getSession().then(({ data }) => {
            setUser(data.session?.user ?? null);
            setReady(true);
        });
        const { data } = supabase.auth.onAuthStateChange((_event, session) => {
            setUser(session?.user ?? null);
            if (session) setShowSignIn(false);
        });
        return () => data.subscription.unsubscribe();
    }, []);

    // Send people back to the page they were on after signing in.
    const redirectTo = () => window.location.origin + window.location.pathname + window.location.search;

    const signInWithGoogle = async () => {
        const { error } = await supabase.auth.signInWithOAuth({
            provider: "google",
            options: { redirectTo: redirectTo() },
        });
        if (error) throw error;
    };

    // Email "magic link": no password to remember or leak.
    const signInWithEmail = async (email) => {
        const { error } = await supabase.auth.signInWithOtp({
            email,
            options: { emailRedirectTo: redirectTo() },
        });
        if (error) throw error;
    };

    const signOut = async () => {
        await supabase?.auth.signOut();
    };

    const profile = user
        ? {
              name: user.user_metadata?.full_name || user.user_metadata?.name || user.email?.split("@")[0] || "You",
              email: user.email,
              avatar: user.user_metadata?.avatar_url || user.user_metadata?.picture || null,
          }
        : null;

    return (
        <AuthContext.Provider
            value={{
                enabled: isAuthEnabled,
                ready,
                googleEnabled,
                user,
                profile,
                signInWithGoogle,
                signInWithEmail,
                signOut,
                showSignIn,
                openSignIn: () => setShowSignIn(true),
                closeSignIn: () => setShowSignIn(false),
            }}
        >
            {children}
        </AuthContext.Provider>
    );
}
