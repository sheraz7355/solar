import { useEffect } from "react";

/**
 * Moves `ref` vertically as the page scrolls. Work happens at most once per
 * frame, and only while the element's frame is on screen.
 * `offsetFor({ top, scrollY, viewport })` returns the shift in px; define it
 * outside the component so it stays stable.
 */
export default function useParallax(ref, offsetFor) {
  useEffect(() => {
    const el = ref.current;
    const frame = el?.parentElement;
    if (!frame || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let request = 0;
    const update = () => {
      request = 0;
      const offset = offsetFor({
        top: frame.getBoundingClientRect().top,
        scrollY: window.scrollY,
        viewport: window.innerHeight,
      });
      el.style.transform = `translate3d(0, ${Math.round(offset * 10) / 10}px, 0)`;
    };
    const onScroll = () => {
      if (!request) request = requestAnimationFrame(update);
    };

    const observer = new IntersectionObserver(([entry]) => {
      window.removeEventListener("scroll", onScroll);
      if (entry.isIntersecting) {
        window.addEventListener("scroll", onScroll, { passive: true });
        onScroll();
      }
    });
    observer.observe(frame);

    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(request);
    };
  }, [ref, offsetFor]);
}
