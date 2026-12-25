"use client";

import { useEffect, useRef } from "react";
import s from "./StreetLamp.module.css";

export default function StreetLamp() {
  const ref = useRef<HTMLDivElement>(null);

  // Broken bulb: mostly steady, then a short random stutter
  useEffect(() => {
    const stage = ref.current?.parentElement;
    if (!stage || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let timer = 0;
    let steps: number[] = [];
    const tick = () => {
      if (!steps.length) {
        const kind = Math.random();
        steps =
          kind < 0.5 ? [0.2, 1, 0.45, 1] // quick blink
          : kind < 0.85 ? [0.1, 0.6, 0.05, 0.9, 1] // stutter
          : [0.05, 0.05, 0.05, 0.3, 0.05, 1]; // nearly dies
      }
      const lit = steps.shift()!;
      stage.style.setProperty("--lit", String(lit));
      const wait = steps.length ? 110 + Math.random() * 130 : 900 + Math.random() * 3500;
      timer = window.setTimeout(tick, wait);
    };
    timer = window.setTimeout(tick, 1500);
    return () => {
      clearTimeout(timer);
      stage.style.removeProperty("--lit");
    };
  }, []);

  return (
    <div ref={ref} className={s.lamp} aria-hidden="true">
      <div className={s.beam} />
      <div className={s.core} />
      <div className={s.pool} />
      <svg className={s.post} viewBox="0 0 200 560">
        <defs>
          <linearGradient id="sl-metal" x1="0" x2="1">
            <stop offset="0" stopColor="#0c0c11" />
            <stop offset="0.4" stopColor="#4b4a58" />
            <stop offset="1" stopColor="#121218" />
          </linearGradient>
        </defs>
        {/* pole, base and curved arm */}
        <path fill="url(#sl-metal)" d="M164 548L167 90H175L178 548ZM156 512H186L192 560H150ZM162 500H180V514H162ZM163 250H179V260H163Z" />
        <path fill="none" stroke="#34333f" strokeWidth="7" d="M171 96C171 30 120 8 60 26" />
        <path fill="none" stroke="#2a2933" strokeWidth="3" d="M171 120C150 100 150 60 122 24" />
        {/* lantern */}
        <path fill="url(#sl-metal)" d="M54 18H66V30H54ZM28 54Q36 28 60 28Q84 28 92 54Z" />
        <path className={s.glass} d="M37 54H83L74 88H46Z" />
        <path fill="none" stroke="#17171e" strokeWidth="4" d="M37 54L46 88H74L83 54M60 54V88" />
        <path fill="#17171e" d="M42 88H78L70 96H50Z" />
      </svg>
      <div className={s.halo} />
    </div>
  );
}