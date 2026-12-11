import { Link } from "react-router-dom";

const UPDATED = "December 12, 2026";
const CONTACT = "https://github.com/ExpensiveMarites/CineVerse/issues";

const Section = ({ title, children }) => (
    <section className="mt-8">
        <h2 className="text-lg font-semibold text-white">{title}</h2>
        <div className="mt-2 space-y-3 leading-7 text-neutral-300">{children}</div>
    </section>
);

function Privacy() {
    return (
        <>
            <Section title="What we collect">
                <p>
                    You can use CineVerse without an account. In that case your Favorites, Continue watching and
                    recent searches are stored only in your own browser.
                </p>
                <p>If you sign in, we store:</p>
                <ul className="list-disc space-y-1 pl-6">
                    <li>your email address, and your name and profile picture if you sign in with Google;</li>
                    <li>the titles you add to Favorites;</li>
                    <li>your Continue watching list (which title, season and episode you last played).</li>
                </ul>
                <p>We never ask for or store a password. You sign in with Google or a one-time email link.</p>
            </Section>
            <Section title="How we use it">
                <p>
                    Only to sign you in and show your Favorites and Continue watching on every device you use. We
                    don't sell your data, show ads based on it, or share it with anyone except the services below
                    that run CineVerse.
                </p>
            </Section>
            <Section title="Services we use">
                <ul className="list-disc space-y-1 pl-6">
                    <li>Supabase stores accounts and the lists above. Each person can only read their own data.</li>
                    <li>Google, if you choose to sign in with Google.</li>
                    <li>Vercel hosts the website.</li>
                    <li>TMDB provides movie and TV information and images.</li>
                    <li>
                        Videos play in players from third-party servers. They have their own privacy practices,
                        which CineVerse doesn't control.
                    </li>
                </ul>
            </Section>
            <Section title="Your choices">
                <p>
                    You can remove any title from Favorites or Continue watching at any time, and sign out from
                    the account menu. To delete your account and all its data, contact us and we'll delete it.
                </p>
            </Section>
        </>
    );
}

function Terms() {
    return (
        <>
            <Section title="Using CineVerse">
                <p>
                    CineVerse is a free personal project for browsing movies and TV shows. By using it you agree to
                    these terms. Use it only for lawful, personal purposes.
                </p>
            </Section>
            <Section title="Content">
                <p>
                    Movie and TV information and images come from TMDB. This product uses the TMDB API but is not
                    endorsed or certified by TMDB. Videos are played from third-party servers that CineVerse doesn't
                    host or control, and they may be unavailable or change at any time.
                </p>
            </Section>
            <Section title="Your account">
                <p>
                    You're responsible for activity on your account. We may remove accounts that abuse the service.
                    You can stop using CineVerse and ask us to delete your account at any time.
                </p>
            </Section>
            <Section title="No warranty">
                <p>
                    CineVerse is provided as it is, without guarantees that it will always be available or free of
                    errors. We aren't liable for any loss from using it.
                </p>
            </Section>
            <Section title="Changes">
                <p>We may update these terms. The date at the top shows the latest version.</p>
            </Section>
        </>
    );
}

function LegalPage({ type }) {
    const isPrivacy = type === "privacy";
    return (
        <div className="min-h-screen bg-transparent pb-20 pt-28 text-white">
            <article className="mx-auto max-w-3xl px-4 sm:px-8">
                <h1 className="text-3xl font-bold sm:text-4xl">{isPrivacy ? "Privacy policy" : "Terms of service"}</h1>
                <p className="mt-2 text-sm text-neutral-500">Last updated {UPDATED}</p>
                {isPrivacy ? <Privacy /> : <Terms />}
                <Section title="Contact">
                    <p>
                        Questions or account deletion requests:{" "}
                        <a href={CONTACT} target="_blank" rel="noreferrer" className="text-brand-red hover:underline">
                            open an issue on GitHub
                        </a>
                        .
                    </p>
                </Section>
                <p className="mt-10 text-sm text-neutral-500">
                    See also the{" "}
                    <Link to={isPrivacy ? "/terms" : "/privacy"} className="text-neutral-300 hover:text-white">
                        {isPrivacy ? "terms of service" : "privacy policy"}
                    </Link>
                    .
                </p>
            </article>
        </div>
    );
}

export default LegalPage;
