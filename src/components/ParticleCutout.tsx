"use client";

import { useEffect, useRef } from "react";

// Tuning knobs
const RES = 512;       // canvas resolution (width); height follows the image ratio
const STEP_DESKTOP = 2; // particle size in canvas px on desktop (smaller = finer dust, more particles)
const STEP_PHONE = 3;   // phones get fewer, slightly bigger pieces to stay smooth
const RADIUS = 100;    // how close the cursor must be to scatter pixels
const SPARKS = false;  // true = scattered pieces turn orange instead of keeping the photo colors

interface Particle {
  ox: number;
  oy: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  c: string;
}

export default function ParticleCutout({
  src,
  label,
  className,
}: {
  src: string;
  label: string;
  className?: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const cv = ref.current;
    const ctx = cv?.getContext("2d");
    if (!cv || !ctx) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const STEP = window.innerWidth < 768 ? STEP_PHONE : STEP_DESKTOP;
    const parts: Particle[] = [];
    const s = RES / 320; // keeps the feel the same at any resolution
    let H = RES;
    let alive = true;
    let running = false;
    let visible = true;
    let pointerIn = false;
    let mx = -9999;
    let my = -9999;
    let raf = 0;

    const img = new Image();
    img.src = src;

    const step = () => {
      ctx.clearRect(0, 0, RES, H);
      ctx.drawImage(img, 0, 0, RES, H);

      const moved: Particle[] = [];
      const R = RADIUS * (RES / 512);
      for (let i = 0; i < parts.length; i++) {
        const p = parts[i];
        const dx = p.x - mx;
        const dy = p.y - my;
        const dist = Math.hypot(dx, dy);
        if (dist < R) {
          const f = (1 - dist / R) * 3.2 * s;
          p.vx += (dx / (dist + 1)) * f + (Math.random() - 0.4) * 1.4 * s;
          p.vy += (dy / (dist + 1)) * f - Math.random() * 1.2 * s;
        }
        p.vx += (p.ox - p.x) * 0.035;
        p.vy += (p.oy - p.y) * 0.035;
        p.vx *= 0.9;
        p.vy *= 0.9;
        p.x += p.vx;
        p.y += p.vy;
        if (Math.hypot(p.x - p.ox, p.y - p.oy) > 1.2) moved.push(p);
      }

      // Cut a hole in the photo where each piece used to be, then draw the loose pieces
      for (let i = 0; i < moved.length; i++) ctx.clearRect(moved[i].ox, moved[i].oy, STEP, STEP);
      for (let i = 0; i < moved.length; i++) {
        const p = moved[i];
        const off = Math.hypot(p.x - p.ox, p.y - p.oy);
        ctx.globalAlpha = Math.max(0.25, 1 - off / (90 * s));
        ctx.fillStyle = SPARKS ? "#fb923c" : p.c;
        ctx.fillRect(p.x, p.y, STEP, STEP);
      }
      ctx.globalAlpha = 1;
      return moved.length > 0;
    };

    const loop = () => {
      raf = 0;
      if (!alive || !visible) {
        running = false;
        return;
      }
      const busy = step();
      if (busy || pointerIn) raf = requestAnimationFrame(loop);
      else running = false; // everything is back in place: stop drawing
    };

    const wake = () => {
      if (running || !visible) return;
      running = true;
      raf = requestAnimationFrame(loop);
    };

    const onMove = (e: PointerEvent) => {
      const r = cv.getBoundingClientRect();
      const x = ((e.clientX - r.left) * RES) / r.width;
      const y = ((e.clientY - r.top) * H) / r.height;
      if (x >= 0 && x <= RES && y >= 0 && y <= H) {
        mx = x;
        my = y;
        pointerIn = true;
        wake();
      } else {
        mx = my = -9999;
        pointerIn = false;
      }
    };
    const onLeave = () => {
      mx = my = -9999;
      pointerIn = false;
    };
    const onUp = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") onLeave(); // touch: scatter on tap, then let go
    };

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && parts.length) wake();
    });

    img.onload = () => {
      if (!alive) return;
      H = Math.round((RES * img.naturalHeight) / img.naturalWidth);
      cv.width = RES;
      cv.height = H;
      ctx.drawImage(img, 0, 0, RES, H);
      if (reduce) return; // no effect for people who ask for less motion

      const off = document.createElement("canvas");
      off.width = RES;
      off.height = H;
      const o = off.getContext("2d", { willReadFrequently: true });
      if (!o) return;
      o.drawImage(img, 0, 0, RES, H);
      const d = o.getImageData(0, 0, RES, H).data;
      for (let y = 0; y < H; y += STEP) {
        for (let x = 0; x < RES; x += STEP) {
          const i = (y * RES + x) * 4;
          if (d[i + 3] > 128) {
            parts.push({ ox: x, oy: y, x, y, vx: 0, vy: 0, c: `rgb(${d[i]},${d[i + 1]},${d[i + 2]})` });
          }
        }
      }

      io.observe(cv);
      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerdown", onMove);
      window.addEventListener("pointerup", onUp);
      window.addEventListener("pointercancel", onLeave);
      document.documentElement.addEventListener("pointerleave", onLeave);
    };

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onLeave);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    };
  }, [src]);

  return <canvas ref={ref} role="img" aria-label={label} width={RES} height={RES} className={className} />;
}