"use client";

import { useEffect, useRef } from "react";

// Tuning knobs
const SCREENS_TO_COVER = 2;   // scroll distance (in screen heights) for the circle to fill the page
const MAX_PAGE_SHARE = 0.5;   // but never more than this share of the whole page (short pages)
const TEXT_FLIP_AT = 0.6;     // progress at which text turns white

export default function ScrollReveal() {
  const ref = useRef(null);

  useEffect(() => {
    const root = document.documentElement;
    let ticking = false;

    const update = () => {
      ticking = false;
      const el = ref.current;
      if (!el) return;

      const viewH = window.innerHeight;
      const max = root.scrollHeight - viewH;
      const distance = Math.max(
        1,
        Math.min(viewH * SCREENS_TO_COVER, max * MAX_PAGE_SHARE)
      );

      const raw = max > 0 ? Math.min(window.scrollY / distance, 1) : 0;
      const eased = 1 - Math.pow(1 - raw, 2); // ease-out

      // Use the overlay's own size so address-bar changes don't cause jumps
      const rect = el.getBoundingClientRect();
      const diagonal = Math.hypot(rect.width, rect.height) * 1.05;

      el.style.clipPath = `circle(${eased * diagonal}px at 100% 100%)`;

      root.style.setProperty("--reveal", eased.toFixed(3));
      root.classList.toggle("reveal-dark", eased > TEXT_FLIP_AT);
    };

    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);

    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      root.classList.remove("reveal-dark");
      root.style.removeProperty("--reveal");
    };
  }, []);

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className="pointer-events-none fixed left-0 top-0 -z-10 w-screen bg-black"
      style={{
        height: "100lvh", // full height even when the mobile address bar hides
        clipPath: "circle(0px at 100% 100%)",
        willChange: "clip-path",
      }}
    />
  );
}