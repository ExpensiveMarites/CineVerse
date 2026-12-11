import { useRef } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

// Horizontal row with arrow buttons on desktop and swipe on touch.
function ScrollRow({ children, className = "" }) {
    const ref = useRef(null);
    const scroll = (dir) => {
        const el = ref.current;
        if (el) el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: "smooth" });
    };

    const arrow =
        "absolute top-1/2 z-10 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/10 bg-black/70 text-white opacity-0 transition hover:bg-brand-red group-hover/row:opacity-100 md:flex";

    return (
        <div className="group/row relative">
            <button aria-label="Scroll left" onClick={() => scroll(-1)} className={`${arrow} -left-3`}>
                <ChevronLeft size={20} />
            </button>
            <div ref={ref} className={`scrollbar-hide flex snap-x gap-3 overflow-x-auto pb-2 sm:gap-4 ${className}`}>
                {children}
            </div>
            <button aria-label="Scroll right" onClick={() => scroll(1)} className={`${arrow} -right-3`}>
                <ChevronRight size={20} />
            </button>
        </div>
    );
}

export default ScrollRow;
