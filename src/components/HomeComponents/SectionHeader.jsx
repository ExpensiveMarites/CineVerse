import { Link } from "react-router-dom";

function SectionHeader({ title, subtitle, to, linkLabel = "See all", children }) {
    return (
        <div className="mb-4 flex items-end justify-between gap-4 sm:mb-6">
            <div className="min-w-0">
                <h2 className="flex items-center gap-3 text-xl font-bold text-white sm:text-2xl md:text-3xl">
                    <span className="h-6 w-1 rounded-full bg-brand-red sm:h-7" aria-hidden="true" />
                    {title}
                </h2>
                {subtitle && <p className="mt-1 pl-4 text-xs text-neutral-400 sm:text-sm">{subtitle}</p>}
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
