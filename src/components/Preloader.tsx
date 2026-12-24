"use client";

import { useEffect, useRef, useState } from "react";
import { finishTask, getSnapshot, openSite, registerPreloader, setModelBytes, setTask } from "./loadingStore";
import styles from "./Preloader.module.css";

registerPreloader(); // lets the Hero know it should wait for this loader

const DIR = "/models/services/";

// [symbol, x from head (px), size (rem), delay (s), colour]
const NOTES: [string, number, number, number, string][] = [
  ["♪", -70, 1.8, 0, "#fb923c"], ["♫", 58, 2.2, 0.5, "#c084fc"], ["♩", -48, 1.4, 1.1, "#22d3ee"],
  ["♬", 76, 1.6, 1.6, "#fb923c"], ["♪", -90, 1.3, 2.1, "#c084fc"], ["♫", 44, 1.4, 2.6, "#22d3ee"],
];

type Props = {
  model?: string | null; // the .glb to download up front (null = none)
  images?: string[];
  minMs?: number;
  maxMs?: number;
};

export default function Preloader({ model = "/models/ronnel-web.glb", images = ["/ronnel.png"], minMs = 3500, maxMs = 25000 }: Props) {
  const [phase, setPhase] = useState<"loading" | "exit" | "gone">("loading");
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const numRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    const canvas = canvasRef.current;
    if (!root || !canvas) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const html = document.documentElement;
    const prevOverflow = html.style.overflow;
    html.style.overflow = "hidden";
    const inerted = Array.from(document.body.children).filter((el) => !el.contains(root) && !el.hasAttribute("inert"));
    inerted.forEach((el) => el.setAttribute("inert", ""));
    const timers: number[] = [];
    const abort = new AbortController();
    let dead = false;

    // ---- Loading tasks ----
    const onLoad = () => finishTask("page");
    if (document.readyState === "complete") onLoad();
    else window.addEventListener("load", onLoad, { once: true });
    (document.fonts?.ready ?? Promise.resolve()).then(() => finishTask("fonts"), () => finishTask("fonts"));

    const urls = Array.from(new Set([...images, ...Array.from(document.images).map((i) => i.currentSrc || i.src).filter(Boolean)]));
    // the Services section's files, so he is ready when visitors scroll there
    const extras = ["character", "idle", "walking", "standard_run", "left_strafe_walking", "left_strafe",
      "right_strafe_walking", "right_strafe", "hologram_Idle", "after_digital", "fall_flat"]
      .map((f) => DIR + f + ".fbx")
      .concat(DIR + "basecolor.png", DIR + "normal.png");
    const count = urls.length + extras.length;
    let loaded = 0;
    const bump = () => setTask("images", ++loaded / count);
    urls.forEach((u) => {
      const im = new Image();
      im.onload = im.onerror = bump;
      im.src = u;
    });
    extras.forEach((u) => {
      fetch(u, { signal: abort.signal }).then((r) => r.arrayBuffer()).then(bump, bump);
    });

    if (!model) finishTask("model");
    else
      (async () => {
        try {
          const res = await fetch(model, { signal: abort.signal });
          const total = Number(res.headers.get("content-length")) || 0;
          const reader = res.body?.getReader();
          if (!reader) await res.arrayBuffer();
          else {
            let got = 0;
            for (;;) {
              const { done, value } = await reader.read();
              if (done) break;
              got += value.length;
              setModelBytes(got, total);
              setTask("model", 0.9 * (total ? Math.min(1, got / total) : 1 - 1 / (1 + got / 2e7)));
            }
          }
          setTask("model", 0.9);
          timers.push(window.setTimeout(() => finishTask("model"), 8000));
        } catch {
          finishTask("model");
        }
      })();

    // ---- Scene (drawn in a background thread) ----
    let readyAt = 0;
    let worker: Worker | null = null;
    const view = canvas.cloneNode() as HTMLCanvasElement;
    if ("transferControlToOffscreen" in view) {
      canvas.style.display = "none";
      canvas.after(view);
      view.style.display = "";
      worker = new Worker(new URL("./preloaderScene.worker.ts", import.meta.url));
      worker.onmessage = (e) => {
        readyAt = performance.now();
        if (e.data === "ready") root.dataset.ready = "1";
      };
      worker.onerror = () => (readyAt = 1);
      const offscreen = view.transferControlToOffscreen();
      worker.postMessage(
        { canvas: offscreen, width: root.clientWidth, height: root.clientHeight, ratio: Math.min(window.devicePixelRatio, 1.5) },
        [offscreen]
      );
    } else readyAt = 1; // very old browsers: lamp only

    const resize = () => {
      const w = root.clientWidth;
      const h = root.clientHeight;
      worker?.postMessage({ width: w, height: h });
      const visible = Math.max(1.7 / 0.38, 1.9 / (w / h));
      const floor = h * 0.72;
      const headTop = floor - (1.7 / visible) * h;
      const off = Math.min(w * 0.18, h * 0.13);
      const ly = Math.max(70, headTop - h * 0.05);
      const set = (name: string, value: string) => root.style.setProperty(name, value);
      set("--lx", w / 2 + off + "px");
      set("--ly", ly + "px");
      set("--len", floor - ly + "px");
      set("--floor", floor + "px");
      set("--head", headTop + 30 + "px");
      set("--tilt", Math.atan2(off, floor - ly) + "rad");
    };
    resize();
    window.addEventListener("resize", resize);

    // ---- Loop ----
    const t0 = performance.now();
    let last = t0;
    let shown = 0;
    let exiting = false;
    let raf = 0;
    let nextFlicker = t0 + 900;
    let steps: number[] = [];
    let stepAt = 0;
    let lit = 1;

    const release = () => {
      html.style.overflow = prevOverflow;
      inerted.forEach((el) => el.removeAttribute("inert"));
    };

    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(now - last, 64);
      last = now;

      // Broken bulb: a short stutter every few seconds (off for reduced motion)
      if (!reduce && now > nextFlicker) {
        steps = Math.random() < 0.5 ? [0.15, 1, 0.3, 1] : [0.05, 0.05, 0.7, 1];
        nextFlicker = now + 1200 + Math.random() * 2600;
      }
      if (steps.length && now > stepAt) {
        lit = steps.shift()!;
        stepAt = now + 90 + Math.random() * 90;
        root.style.setProperty("--lit", String(lit));
      }
      worker?.postMessage({ lit });
      if (exiting) return;

      const snap = getSnapshot();
      const elapsed = now - t0;
      shown += (Math.min(snap.value, elapsed / minMs) - shown) * Math.min(1, dt * 0.006);
      if (numRef.current) numRef.current.textContent = String(Math.round(shown * 100));
      root.style.setProperty("--p", shown.toFixed(3));

      // wait for loading, and give him a moment on screen
      if ((snap.value >= 0.999 && shown >= 0.995 && readyAt && now - readyAt > 4500) || elapsed > maxMs) {
        exiting = true;
        if (numRef.current) numRef.current.textContent = "100";
        root.style.setProperty("--p", "1");
        setPhase("exit");
        timers.push(window.setTimeout(openSite, 500));
        timers.push(window.setTimeout(() => {
          cancelAnimationFrame(raf);
          release();
          worker?.terminate();
          view.remove();
          setPhase("gone");
        }, 1300));
      }
    };
    raf = requestAnimationFrame(loop);

    return () => {
      dead = true;
      abort.abort();
      timers.forEach((t) => clearTimeout(t));
      cancelAnimationFrame(raf);
      window.removeEventListener("load", onLoad);
      window.removeEventListener("resize", resize);
      worker?.terminate();
          view.remove();
      release();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (phase === "gone") return null;

  return (
    <div ref={rootRef} className={`${styles.root} ${phase === "exit" ? styles.exit : ""}`} role="status" aria-label="Loading portfolio">
      <noscript>
        <style>{`.${styles.root}{display:none!important}`}</style>
      </noscript>
      <div className={styles.cone} aria-hidden="true" />
      <div className={styles.pool} aria-hidden="true" />
      <canvas ref={canvasRef} className={styles.canvas} aria-hidden="true" />
      <div className={styles.lamp} aria-hidden="true"><i /><b /><em /></div>
      <div className={styles.notes} aria-hidden="true">
        {NOTES.map(([symbol, x, size, delay, color], i) => (
          <span key={i} style={{ left: x, fontSize: `${size}rem`, animationDelay: `${delay}s`, color }}>{symbol}</span>
        ))}
      </div>
      <div className={styles.meta} aria-hidden="true">
        <p>Ronnel · Web Developer &amp; Designer</p>
        <div className="font-russo"><b ref={numRef}>0</b>%</div>
        <div className={styles.rule}><i /></div>
        <small>Tuning in…</small>
      </div>
    </div>
  );
}
