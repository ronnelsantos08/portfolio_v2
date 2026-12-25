"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import { Anton } from "next/font/google";
import s from "./BigTitle.module.css";

const anton = Anton({ weight: "400", subsets: ["latin"] });

export default function BigTitle() {
  const ref = useRef<HTMLHeadingElement>(null);

  // --p goes 0 -> 1 as the section arrives and he walks in
  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const el = ref.current;
      const section = el?.closest("section");
      if (!el || !section) return;
      const vh = window.innerHeight;
      const p = (vh * 0.4 - section.getBoundingClientRect().top) / (vh * 1.3);
      el.style.setProperty("--p", String(Math.max(0, Math.min(1, p))));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <h2 ref={ref} className={`${s.title} ${anton.className}`} aria-label="Experience">
      {[..."EXPERIENCE"].map((letter, i) => (
        <span key={i} aria-hidden="true" style={{ "--i": i } as CSSProperties}>
          <b>{letter}</b>
        </span>
      ))}
    </h2>
  );
}