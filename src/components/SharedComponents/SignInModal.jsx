import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Heart, History, Mail, MonitorSmartphone, X } from "lucide-react";
import { useAuth } from "../../context/AuthContext";

const GoogleLogo = () => (
    <svg viewBox="0 0 48 48" className="h-5 w-5" aria-hidden="true">
        <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
        <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
        <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
        <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
);

function SignInModal() {
    const { showSignIn, closeSignIn, signInWithGoogle, signInWithEmail, googleEnabled } = useAuth();
    const [email, setEmail] = useState("");
    const [status, setStatus] = useState("idle"); // idle | sending | sent
    const [error, setError] = useState("");

    useEffect(() => {
        if (!showSignIn) return;
        setStatus("idle");
        setError("");
        const onKey = (e) => e.key === "Escape" && closeSignIn();
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [showSignIn, closeSignIn]);

    const google = async () => {
        setError("");
        try {
            await signInWithGoogle();
        } catch {
            setError("Couldn't open Google login. Try again or use your email.");
        }
    };

    const sendLink = async (e) => {
        e.preventDefault();
        const value = email.trim();
        if (!/^\S+@\S+\.\S+$/.test(value)) {
            setError("Enter a valid email address.");
            return;
        }
        setError("");
        setStatus("sending");
        try {
            await signInWithEmail(value);
            setStatus("sent");
        } catch (err) {
            setStatus("idle");
            setError(
                /rate|seconds/i.test(err?.message || "")
                    ? "Too many tries. Wait a minute and try again."
                    : "Couldn't send the link. Check the address and try again."
            );
        }
    };

    return (
        <AnimatePresence>
            {showSignIn && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="fixed inset-0 z-[1001] flex items-center justify-center bg-black/85 p-4 backdrop-blur-md"
                    onMouseDown={closeSignIn}
                >
                    <motion.div
                        initial={{ y: 16, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        exit={{ y: 16, opacity: 0 }}
                        onMouseDown={(e) => e.stopPropagation()}
                        role="dialog"
                        aria-label="Log in or sign up"
                        className="relative w-full max-w-md overflow-hidden rounded-2xl border border-white/10 bg-neutral-950 text-white shadow-2xl"
                    >
                        <button onClick={closeSignIn} aria-label="Close" className="absolute right-3 top-3 rounded-full p-2 text-neutral-400 hover:bg-white/10 hover:text-white">
                            <X size={18} />
                        </button>

                        <div className="p-6 sm:p-8">
                            <p className="text-2xl font-display font-bold tracking-wide">
                                <span className="gold-text">CINE</span>VERSE
                            </p>
                            <h2 className="mt-4 text-2xl font-bold">Log in or sign up</h2>
                            <p className="mt-1 text-sm text-neutral-400">New here? Your account is created automatically. Keep your Favorites and progress on every device.</p>

                            <ul className="mt-5 space-y-2 text-sm text-neutral-300">
                                <li className="flex items-center gap-3"><Heart size={16} className="text-brand-red" /> Favorites saved to your account</li>
                                <li className="flex items-center gap-3"><History size={16} className="text-brand-red" /> Continue watching where you left off</li>
                                <li className="flex items-center gap-3"><MonitorSmartphone size={16} className="text-brand-red" /> Same list on phone and computer</li>
                            </ul>

                            {status === "sent" ? (
                                <div className="mt-6 rounded-xl border border-white/10 bg-white/5 p-5 text-center">
                                    <Mail className="mx-auto text-brand-red" size={32} />
                                    <p className="mt-3 font-semibold">Check your email</p>
                                    <p className="mt-1 text-sm text-neutral-400">
                                        We sent a login link to <span className="text-white">{email.trim()}</span>. Open it on this device.
                                    </p>
                                    <button onClick={() => setStatus("idle")} className="mt-4 text-sm text-neutral-400 hover:text-white">
                                        Use a different email
                                    </button>
                                </div>
                            ) : (
                                <>
                                    {googleEnabled && (
                                        <>
                                        <button
                                            onClick={google}
                                            className="mt-6 flex w-full items-center justify-center gap-3 rounded-lg bg-white px-4 py-3 font-semibold text-neutral-900 transition hover:bg-neutral-200"
                                        >
                                            <GoogleLogo /> Continue with Google
                                        </button>
    
                                        <div className="my-5 flex items-center gap-3 text-xs text-neutral-500">
                                            <span className="h-px flex-1 bg-white/10" /> or <span className="h-px flex-1 bg-white/10" />
                                        </div>
                                            </>
                                    )}

                                    <form onSubmit={sendLink} noValidate className={googleEnabled ? "" : "mt-6"}>
                                        <label htmlFor="signin-email" className="text-sm text-neutral-300">
                                            Email
                                        </label>
                                        <input
                                            id="signin-email"
                                            type="email"
                                            autoComplete="email"
                                            value={email}
                                            onChange={(e) => {
                                                setEmail(e.target.value);
                                                setError("");
                                            }}
                                            placeholder="name@example.com"
                                            className="mt-1.5 w-full rounded-lg border border-white/10 bg-neutral-900 px-4 py-3 text-white outline-none placeholder:text-neutral-600 focus:border-brand-red"
                                        />
                                        <button
                                            type="submit"
                                            disabled={status === "sending"}
                                            className="mt-3 w-full rounded-lg bg-brand-red px-4 py-3 font-semibold text-neutral-950 transition hover:bg-red-700 disabled:opacity-60"
                                        >
                                            {status === "sending" ? "Sending link…" : "Email me a login link"}
                                        </button>
                                    </form>
                                </>
                            )}

                            {error && <p className="mt-3 text-sm text-red-400">{error}</p>}

                            <p className="mt-6 text-center text-xs text-neutral-500">No password needed. You can keep using CineVerse without an account.</p>
                        </div>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    );
}

export default SignInModal;
