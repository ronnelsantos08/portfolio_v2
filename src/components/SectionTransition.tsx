"use client";

import { useEffect, useRef } from "react";

// 0..1 as v goes from a to b, with a soft start and end
const ramp = (v: number, a: number, b: number) => {
  const x = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return x * x * (3 - 2 * x);
};

const STARS = [
  [8, 14], [17, 41], [23, 9], [31, 27], [39, 6], [46, 35], [55, 16], [63, 44],
  [69, 8], [76, 29], [84, 13], [91, 38], [13, 63], [87, 61], [51, 55], [34, 52],
];
const starField = STARS.map(
  ([x, y], i) => `radial-gradient(${1 + (i % 3) * 0.5}px at ${x}% ${y}%, #fff, transparent 100%)`
).join(",");

export default function SectionTransition() {
  const rootRef = useRef<HTMLDivElement>(null);
  const duskRef = useRef<HTMLDivElement>(null);
  const nightRef = useRef<HTMLDivElement>(null);
  const starsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const next = document.getElementById("experience");
      const root = rootRef.current;
      if (!next || !root || !duskRef.current || !nightRef.current || !starsRef.current) return;
      // distance of Experience from the top of the screen, in screens (never at the top of the page)
      const t = window.scrollY < window.innerHeight ? 99 : next.getBoundingClientRect().top / window.innerHeight;
      const leave = ramp(-t, 0, 0.35); // clears once Experience is in place
      root.style.visibility = t < 1.35 && leave < 1 ? "visible" : "hidden";
      root.style.opacity = String(1 - leave);
      duskRef.current.style.opacity = String(ramp(-t, -1.35, -1.1));
      nightRef.current.style.opacity = String(ramp(-t, -1.2, -0.95));
      starsRef.current.style.opacity = String(ramp(-t, -1.05, -0.6) * 0.8);
      starsRef.current.style.transform = `translateY(${t * 6}vh)`;
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    // check again when the page height changes, as sections finish loading
    const watcher = new ResizeObserver(onScroll);
    watcher.observe(document.body);
    return () => {
      cancelAnimationFrame(raf);
      watcher.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <div ref={rootRef} aria-hidden="true" className="pointer-events-none fixed inset-0 z-40" style={{ visibility: "hidden" }}>
      {/* sunset: tints the page like real evening light */}
      <div
        ref={duskRef}
        className="absolute inset-0"
        style={{ opacity: 0, mixBlendMode: "multiply", background: "linear-gradient(#27245c, #8a4a86 55%, #ff9a5a)" }}
      />
      {/* night: the same colours as the Experience background, so there is no seam */}
      <div
        ref={nightRef}
        className="absolute inset-0"
        style={{ opacity: 0, background: "radial-gradient(circle at 50% 55%, #17132a, #05050a 70%)" }}
      />
      <div ref={starsRef} className="absolute inset-0" style={{ opacity: 0, backgroundImage: starField }} />
    </div>
  );
}