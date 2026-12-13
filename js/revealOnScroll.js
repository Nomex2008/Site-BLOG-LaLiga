/**
 * Appear animation of blocks while opening and scrolling the page.
 * Every element with the class "reveal" gets "reveal-ready" (hidden)
 * and later "reveal-visible" when it comes into the viewport.
 * The router renders new HTML into #router-view -> new elements are watched too.
 */
export default function initRevealOnScroll(rootElmId) {
    const rootElm = document.getElementById(rootElmId);
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const observer = (!reduceMotion && "IntersectionObserver" in window)
        ? new IntersectionObserver(onIntersection, {
            threshold: 0.12,
            rootMargin: "0px 0px -40px 0px"
        })
        : null;

    function onIntersection(entries) {
        entries.forEach((entry) => {
            if (entry.isIntersecting) {
                entry.target.classList.add("reveal-visible");
                observer.unobserve(entry.target);
            }
        });
    }

    function findNewElements() {
        const elements = document.querySelectorAll(".reveal:not(.reveal-ready)");

        elements.forEach((element, index) => {
            if (!observer) return;

            element.classList.add("reveal-ready");
            // small delay one after another (max 6 steps)
            element.style.setProperty("--reveal-delay", `${Math.min(index, 6) * 90}ms`);
            observer.observe(element);
        });
    }

    findNewElements();

    if (rootElm) {
        new MutationObserver(findNewElements).observe(rootElm, {
            childList: true,
            subtree: true
        });
    }
}