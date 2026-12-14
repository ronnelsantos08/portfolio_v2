"use client";

import { useEffect, useRef } from "react";

export default function ScrollReveal() {
  const ref = useRef(null);

  useEffect(() => {
    const update = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const progress = max > 0 ? Math.min(window.scrollY / (max * 0.6), 1) : 0;

      if (ref.current) {
        ref.current.style.clipPath = `circle(${progress * 142}% at 100% 100%)`;
      }
      // Flip text to white once the circle covers most of the screen
      document.documentElement.classList.toggle("reveal-dark", progress > 0.6);
    };

    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      document.documentElement.classList.remove("reveal-dark");
    };
  }, []);

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 bg-black"
      style={{ clipPath: "circle(0% at 100% 100%)" }}
    />
  );
}