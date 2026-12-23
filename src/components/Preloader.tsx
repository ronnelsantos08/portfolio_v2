"use client";

import { useEffect, useRef, useState } from "react";
import { createBust } from "./bustParticles";
import {
  finishTask,
  getSnapshot,
  openSite,
  registerPreloader,
  setModelBytes,
  setTask,
  type LoadingSnapshot,
} from "./loadingStore";
import styles from "./Preloader.module.css";

registerPreloader(); // lets the Hero know it should wait for this loader

// Cloud positions: [left %, top %, drift x (vw), drift y (vh)]
const CLOUDS = [
  [10, 12, -50, -30], [40, 5, -10, -55], [70, 10, 25, -50], [95, 20, 55, -25],
  [5, 50, -65, 0], [35, 45, -35, -15], [65, 55, 35, 15], [95, 55, 65, 0],
  [12, 90, -50, 35], [42, 95, -10, 55], [70, 88, 20, 50], [92, 92, 55, 35],
];

/* One soft, ragged cloud puff, generated once */
function makeCloud(): string {
  const S = 256;
  const cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const g = cv.getContext("2d");
  if (!g) return "";
  const img = g.createImageData(S, S);
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const u = (x / S) * 2 - 1;
      const v = (y / S) * 2 - 1;
      const n =
        Math.sin(u * 7 + Math.sin(v * 5) * 2) * 0.12 +
        Math.sin(v * 11 - u * 4 + Math.sin(u * 9)) * 0.08 +
        Math.sin((u + v) * 23 + Math.sin(v * 17)) * 0.03;
      const d = Math.hypot(u, v);
      const a = Math.min(1, Math.max(0, (1 - d + n) * 2)) * Math.min(1, Math.max(0, (1 - d) * 5));
      const shade = Math.max(0, v); // slightly lilac underneath
      const i = (y * S + x) * 4;
      img.data[i] = 221 - 40 * shade;
      img.data[i + 1] = 196 - 60 * shade;
      img.data[i + 2] = 255 - 6 * shade;
      img.data[i + 3] = 255 * a * a * (3 - 2 * a);
    }
  }
  g.putImageData(img, 0, 0);
  return cv.toDataURL("image/png");
}
const mb = (n: number) => (n / 1048576).toFixed(1);

function describe(s: LoadingSnapshot): [string, string] {
  if (s.model < 0.9)
    return ["Loading the 3D model", s.totalBytes ? `${mb(s.loaded)} / ${mb(s.totalBytes)} MB` : `${mb(s.loaded)} MB`];
  if (s.fonts < 1) return ["Setting the type", ""];
  if (s.images < 1) return ["Gathering images", ""];
  if (s.model < 1) return ["Waking up the head", ""];
  if (s.page < 1) return ["Final touches", ""];
  return ["Ready", ""];
}

type Props = {
  model?: string | null; // the .glb to download up front (null = none)
  images?: string[]; // extra images to preload
  minMs?: number; // shortest time the loader stays up, so the animation can play
  maxMs?: number; // give up waiting after this long and open the site anyway
};

export default function Preloader({
  model = "/models/ronnel-web.glb",
  images = ["/ronnel.png"],
  minMs = 2400,
  maxMs = 25000,
}: Props) {
  const [phase, setPhase] = useState<"loading" | "exit" | "gone">("loading");
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const numRef = useRef<HTMLElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);
  const bytesRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    const canvas = canvasRef.current;
    if (!root || !canvas) return;
    root.style.setProperty("--cloud", `url(${makeCloud()})`);

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const html = document.documentElement;
    const prevOverflow = html.style.overflow;
    html.style.overflow = "hidden"; // no scrolling behind the loader

    // Keep keyboard focus out of the page while it is covered
    const inerted = Array.from(document.body.children).filter(
      (el) => !el.contains(root) && !el.hasAttribute("inert")
    );
    inerted.forEach((el) => el.setAttribute("inert", ""));

    const timers: number[] = [];
    const abort = new AbortController();
    const bust = createBust(canvas, reduce);

    // ---- 1. Real loading tasks ----
    const onLoad = () => finishTask("page");
    if (document.readyState === "complete") onLoad();
    else window.addEventListener("load", onLoad, { once: true });

    (document.fonts?.ready ?? Promise.resolve()).then(
      () => finishTask("fonts"),
      () => finishTask("fonts")
    );

    const urls = Array.from(
      new Set([...images, ...Array.from(document.images).map((i) => i.currentSrc || i.src).filter(Boolean)])
    );
    if (!urls.length) finishTask("images");
    else {
      let n = 0;
      const bump = () => setTask("images", ++n / urls.length);
      urls.forEach((u) => {
        const im = new Image();
        im.onload = bump;
        im.onerror = bump;
        im.src = u;
      });
    }

    if (!model) finishTask("model");
    else {
      // Download the model with a byte counter. The browser keeps it in its cache,
      // so the 3D scene then loads it instantly. The last 10% waits for the first rendered frame.
      (async () => {
        try {
          const res = await fetch(model, { signal: abort.signal });
          const total = Number(res.headers.get("content-length")) || 0;
          const reader = res.body?.getReader();
          if (!reader) {
            await res.arrayBuffer();
          } else {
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
          // If the 3D head never reports in (not on this page, or it failed), don't wait forever
          timers.push(window.setTimeout(() => finishTask("model"), 8000));
        } catch {
          finishTask("model");
        }
      })();
    }

    // ---- 2. Pointer: poke the particles ----
    const onPtr = (e: PointerEvent) => bust?.pointer(e.clientX, e.clientY);
    const onOut = () => bust?.release();
    window.addEventListener("pointermove", onPtr);
    window.addEventListener("pointerdown", onPtr);
    document.documentElement.addEventListener("pointerleave", onOut);

    // ---- 3. Draw loop ----
    const numEl = numRef.current;
    const labelEl = labelRef.current;
    const bytesEl = bytesRef.current;
    const t0 = performance.now();
    let last = t0;
    let shown = 0;
    let lastPct = -1;
    let lastLabel = "";
    let lastBytes = "";
    let exiting = false;
    let raf = 0;

    const release = () => {
      html.style.overflow = prevOverflow;
      inerted.forEach((el) => el.removeAttribute("inert"));
    };
    const stop = () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onPtr);
      window.removeEventListener("pointerdown", onPtr);
      document.documentElement.removeEventListener("pointerleave", onOut);
    };

    const beginExit = () => {
      if (exiting) return;
      exiting = true;
      shown = 1;
      if (numEl) numEl.textContent = "100";
      root.style.setProperty("--p", "1");
      bust?.draw(1);
      setPhase("exit");
      timers.push(window.setTimeout(openSite, reduce ? 0 : 800)); // hero animations start as the shutters lift
      timers.push(
        window.setTimeout(
          () => {
            release();
            stop();
            setPhase("gone");
          },
          reduce ? 350 : 2000
        )
      );
    };

    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (exiting) return;
      const dt = Math.min(now - last, 64);
      last = now;
      const snap = getSnapshot();
      const elapsed = now - t0;

      // Never faster than the real progress, never faster than the minimum time
      const target = Math.min(snap.value, elapsed / minMs);
      shown += (target - shown) * Math.min(1, dt * 0.006);
      if (target - shown < 0.0008) shown = target;

      const pct = Math.min(100, Math.floor(shown * 100));
      if (numEl && pct !== lastPct) {
        numEl.textContent = String(pct);
        lastPct = pct;
      }
      root.style.setProperty("--p", shown.toFixed(4));

      const [label, bytes] = describe(snap);
      if (labelEl && label !== lastLabel) {
        labelEl.textContent = label;
        lastLabel = label;
      }
      if (bytesEl && bytes !== lastBytes) {
        bytesEl.textContent = bytes || "\u00a0";
        lastBytes = bytes;
      }

      bust?.draw(shown);

      if ((snap.value >= 0.999 && shown >= 0.999) || elapsed > maxMs) beginExit();
    };
    raf = requestAnimationFrame(loop);

    return () => {
      abort.abort();
      timers.forEach((t) => clearTimeout(t));
      window.removeEventListener("load", onLoad);
      stop();
      release();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (phase === "gone") return null;

  return (
    <div
      ref={rootRef}
      className={`${styles.root} ${phase === "exit" ? styles.exit : ""}`}
      role="status"
      aria-busy={phase === "loading"}
      style={{ "--p": 0 } as React.CSSProperties}
    >
      <noscript>
        <style>{`.${styles.root}{display:none!important}`}</style>
      </noscript>

      {/* Five shutters, one per word of your headline. They lift to open the site. */}
      <div className={styles.sky} aria-hidden="true" />
<div className={styles.clouds} aria-hidden="true">
  {CLOUDS.map(([x, y, dx, dy], i) => (
    <span
      key={i}
      style={{ left: `${x}%`, top: `${y}%`, "--dx": `${dx}vw`, "--dy": `${dy}vh`, "--d": `${(i % 4) * 50}ms` } as React.CSSProperties}
    />
  ))}
</div>

      <div className={`${styles.chrome} ${styles.fade}`} aria-hidden="true">
        <span className={`${styles.corner} ${styles.tl} font-russo`}>Ronnel · Portfolio</span>
        <span className={`${styles.corner} ${styles.br}`}>
          <span className={styles.hintMouse}>Take a breath, we'll be ready in a moment.</span>
          <span className={styles.hintTouch}>Building</span>
        </span>
      </div>

      <div className={`${styles.content} ${styles.fade}`}>
        <div className={styles.card}>
          <span className={styles.block} aria-hidden="true" />
          <span className={styles.outline} aria-hidden="true" />
          <div className={styles.frame}>
            <span className={styles.dots} aria-hidden="true" />
            <canvas ref={canvasRef} className={styles.canvas} aria-hidden="true" />
          </div>
          <div className={styles.tag}>
            <b>Ronnel</b>
            <span>Web Developer &amp; Designer</span>
          </div>
        </div>

        <div className={styles.meta}>
          <div className={`${styles.count} font-russo`} aria-hidden="true">
            <b ref={numRef}>0</b>
            <i>%</i>
          </div>
          <p className={styles.status} aria-hidden="true">
            <span ref={labelRef}>Getting ready</span>
            <span ref={bytesRef}>&nbsp;</span>
          </p>
        </div>

        <div className={styles.rule} aria-hidden="true">
          <i />
        </div>
        <span className={styles.sr}>Loading portfolio</span>
      </div>
    </div>
  );
}
