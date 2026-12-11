import { Link } from "react-router-dom";

function SectionHeader({ title, subtitle, to, linkLabel = "See all", children }) {
    return (
        <div className="mb-4 flex items-end justify-between gap-4 sm:mb-6">
            <div className="min-w-0">
                <h2 className="font-display text-xl font-semibold tracking-wide text-white sm:text-2xl md:text-3xl">
                    {title}
                </h2>
                <div className="mt-2 flex items-center gap-1.5" aria-hidden="true">
                    <span className="h-px w-16 bg-gradient-to-r from-transparent to-[#E2A93B] sm:w-24" />
                    <span className="h-1.5 w-1.5 rotate-45 bg-[#F2C35A] shadow-[0_0_8px_rgba(242,195,90,0.7)]" />
                    <span className="h-px w-8 bg-gradient-to-r from-[#E2A93B] to-transparent" />
                </div>
                {subtitle && <p className="mt-2 text-xs text-neutral-400 sm:text-sm">{subtitle}</p>}
            </div>
            <div className="flex shrink-0 items-center gap-2">
                {children}
                {to && (
                    <Link to={to} className="text-sm text-neutral-300 transition hover:text-brand-red">
                        {linkLabel} →
                    </Link>
                )}
            </div>
        </div>
    );
}

export default SectionHeader;
