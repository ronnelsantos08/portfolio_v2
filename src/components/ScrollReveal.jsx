// components/ScrollReveal.jsx
"use client";

import { useEffect, useRef } from "react";

// Tuning knobs
const START_ID = "experience"; // the reveal starts at the element with this id
const START_AT = 0.5;          // 0.5 = when its top reaches mid-screen (1 = as it enters, 0 = at the top)
const SCREENS_TO_COVER = 2;   // scroll distance (in screen heights) for the circle to fill the page
const MAX_PAGE_SHARE = 0.5;   // never more than this share of the page left after the start
const TEXT_FLIP_AT = 0.6;     // progress at which text turns white (desktop)
const MOBILE_FLIP_AT = 0.7;   // phones: the black fades in instead of a circle, so flip a little later
const WAVE_SPEED = 0.0015;    // wave travel per scrolled pixel (lower = slower)
const LATTICE_OPACITY = 0.6;  // dims the hex lattice so content stands out (lower = darker)

export default function ScrollReveal() {
  const overlayRef = useRef(null);
  const canvasRef = useRef(null);

  useEffect(() => {
    const root = document.documentElement;
    const overlay = overlayRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // Phones: fewer and bigger hexes, no running lights, redraw only while scrolling,
    // and the black background fades in (no growing circle)
    const lite = window.innerWidth < 768;
    const dpr = lite ? 1 : Math.min(window.devicePixelRatio || 1, 2);
    const N = lite ? 14 : 28;
    const PULSES = lite ? 0 : 140;
    const UNIT_DIV = lite ? 10 : 20;
    const flipAt = lite ? MOBILE_FLIP_AT : TEXT_FLIP_AT;

    if (lite) {
      overlay.style.clipPath = "none";
      overlay.style.opacity = "0";
      overlay.style.willChange = "opacity";
    }

    // ---- Hex lattice (pointy-top hexes, circumradius 1) ----
    const SQ3 = Math.sqrt(3);
    const verts = [];
    const vIndex = {};
    const edges = [];
    const edgeSeen = {};

    const vid = (x, y) => {
      const key = Math.round(x * 100) + "," + Math.round(y * 100);
      if (vIndex[key] === undefined) {
        vIndex[key] = verts.length;
        verts.push([x, y]);
      }
      return vIndex[key];
    };

    for (let q = -N; q <= N; q++) {
      for (let r = -N; r <= N; r++) {
        if (Math.abs(q + r) > N) continue;
        const cx0 = SQ3 * (q + r / 2);
        const cy0 = 1.5 * r;
        const ids = [];
        for (let k = 0; k < 6; k++) {
          const ang = (Math.PI / 180) * (60 * k + 30);
          ids.push(vid(cx0 + Math.cos(ang), cy0 + Math.sin(ang)));
        }
        for (let k = 0; k < 6; k++) {
          const a = ids[k];
          const b = ids[(k + 1) % 6];
          const ek = a < b ? a + "-" + b : b + "-" + a;
          if (!edgeSeen[ek]) {
            edgeSeen[ek] = 1;
            edges.push([a, b]);
          }
        }
      }
    }

    const proj = new Float32Array(verts.length * 3); // x, y, brightness (0..1)

    // Adjacency, so lights can walk from node to node
    const adj = verts.map(() => []);
    edges.forEach(([a, b]) => {
      adj[a].push(b);
      adj[b].push(a);
    });

    const nextNode = (from, at) => {
      const opts = adj[at].filter((n) => n !== from);
      if (!opts.length) return from;
      return opts[Math.floor(Math.random() * opts.length)];
    };

    // ---- Lights travelling along the lines (none on phones) ----
    const pulses = [];
    for (let i = 0; i < PULSES; i++) {
      const e0 = edges[Math.floor(Math.random() * edges.length)];
      const flip = Math.random() < 0.5;
      pulses.push({
        a: flip ? e0[0] : e0[1],
        b: flip ? e0[1] : e0[0],
        t: Math.random(),
        speed: 0.9 + Math.random() * 1.6, // edges per second
      });
    }

    // ---- Glow sprite for nodes and lights ----
    const glow = document.createElement("canvas");
    glow.width = glow.height = 32;
    {
      const g = glow.getContext("2d");
      const grad = g.createRadialGradient(16, 16, 0, 16, 16, 16);
      grad.addColorStop(0, "rgba(255,240,215,1)");
      grad.addColorStop(0.2, "rgba(255,170,70,0.9)");
      grad.addColorStop(0.5, "rgba(251,120,30,0.25)");
      grad.addColorStop(1, "rgba(251,120,30,0)");
      g.fillStyle = grad;
      g.fillRect(0, 0, 32, 32);
    }

    let W = 0;
    let H = 0;
    let progress = 0;
    let last = 0;
    let raf = 0;
    let seenY = -1;    // last scroll position the circle was updated for (-2 = covered state applied)
    let drawnY = -1;   // last scroll position the canvas was drawn for
    let lastDraw = 0;
    let lastReveal = "";
    let lastCovered = false;

    const resize = () => {
      W = overlay.clientWidth;
      H = overlay.clientHeight;
      canvas.width = W * dpr;
      canvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      seenY = -1;
      drawnY = -1;
    };

    const readScroll = (covered) => {
      const viewH = window.innerHeight;
      const max = root.scrollHeight - viewH;
      const section = document.getElementById(START_ID);
      // Measured on each scroll, so it stays right if content above changes height
      const start = section
        ? section.getBoundingClientRect().top + window.scrollY - viewH * START_AT
        : 0;
      const distance = Math.max(
        1,
        Math.min(viewH * SCREENS_TO_COVER, (max - start) * MAX_PAGE_SHARE)
      );
      const raw = max > 0 ? Math.max(0, Math.min((window.scrollY - start) / distance, 1)) : 0;
      progress = 1 - Math.pow(1 - raw, 2); // ease-out

      if (lite) {
        // Phones: the black background fades in with scroll
        overlay.style.opacity = progress.toFixed(3);
      } else {
        const diagonal = Math.hypot(W, H) * 1.05;
        overlay.style.clipPath = `circle(${progress * diagonal}px at 100% 100%)`;
      }

      // Changing a variable on <html> restyles the whole page, so only do it when it really changes.
      // Once the Projects section has turned the page white, everything goes back to light mode.
      const rv = covered ? "0.00" : progress.toFixed(2);
      if (rv !== lastReveal) {
        root.style.setProperty("--reveal", rv);
        lastReveal = rv;
      }
      root.classList.toggle("reveal-dark", !covered && progress > flipAt);
    };

    const draw = (t) => {
      const dt = Math.min((t - last) / 1000, 0.05);
      last = t;
      ctx.clearRect(0, 0, W, H);

      // Wave: fixed viewing angle, surface ripples with scroll position
      const phase = window.scrollY * WAVE_SPEED;
      const rx = 0.85;
      const crx = Math.cos(rx);
      const srx = Math.sin(rx);
      const cam = 60;
      const unit = Math.max(W, H) / UNIT_DIV;
      const mx = W / 2;
      const my = H / 2;
      const ZR = 45;

      for (let i = 0; i < verts.length; i++) {
        const wx = verts[i][0];
        const wy = verts[i][1];
        const h =
          2.6 * Math.sin(0.42 * wx + 0.28 * wy - phase) +
          1.4 * Math.sin(-0.3 * wx + 0.5 * wy + phase * 0.75 + 1.7);
        const y1 = wy * crx - h * srx;
        const z2 = wy * srx + h * crx;
        const s = cam / Math.max(cam + z2, 8);
        proj[i * 3] = mx + wx * unit * s;
        proj[i * 3 + 1] = my + y1 * unit * s;
        const persp = Math.max(0, Math.min(1, 1 - (z2 + ZR) / (2 * ZR)));
        const crest = Math.max(0, Math.min(1, (h + 4) / 8));
        proj[i * 3 + 2] = 0.3 * persp + 0.7 * crest; // crests glow brighter
      }

      // Edges in 3 brightness buckets (dim -> bright)
      const buckets = [[], [], []];
      for (let i = 0; i < edges.length; i++) {
        const e = edges[i];
        const d = (proj[e[0] * 3 + 2] + proj[e[1] * 3 + 2]) / 2;
        buckets[d < 0.33 ? 0 : d < 0.66 ? 1 : 2].push(e);
      }
      const alphas = [0.1, 0.22, 0.4];
      ctx.lineWidth = 1;
      for (let b = 0; b < 3; b++) {
        ctx.strokeStyle = `rgba(251,146,60,${alphas[b]})`;
        ctx.beginPath();
        for (let i = 0; i < buckets[b].length; i++) {
          const e = buckets[b][i];
          ctx.moveTo(proj[e[0] * 3], proj[e[0] * 3 + 1]);
          ctx.lineTo(proj[e[1] * 3], proj[e[1] * 3 + 1]);
        }
        ctx.stroke();
      }

      ctx.globalCompositeOperation = lite ? "source-over" : "lighter";

      // Glowing nodes at every connection (every other one on phones)
      for (let i = 0; i < verts.length; i++) {
        if (lite && i % 2) continue;
        const px = proj[i * 3];
        const py = proj[i * 3 + 1];
        const dep = proj[i * 3 + 2];
        if (px < -20 || px > W + 20 || py < -20 || py > H + 20) continue;
        const tw =
          reduce || lite
            ? 1
            : i % 5 === 0
            ? 0.35 + 0.65 * Math.abs(Math.sin(t * 0.002 + i * 1.7))
            : 1;
        ctx.globalAlpha = (0.2 + 0.6 * dep) * tw;
        const size = 5 + 8 * dep;
        ctx.drawImage(glow, px - size / 2, py - size / 2, size, size);
      }

      // Lights running along the lines
      if (!reduce && pulses.length) {
        ctx.lineWidth = 1.6;
        for (let i = 0; i < pulses.length; i++) {
          const p = pulses[i];
          p.t += p.speed * dt;
          while (p.t >= 1) {
            p.t -= 1;
            const from = p.a;
            const at = p.b;
            p.a = at;
            p.b = nextNode(from, at);
          }
          const ax = proj[p.a * 3];
          const ay = proj[p.a * 3 + 1];
          const bx = proj[p.b * 3];
          const by = proj[p.b * 3 + 1];
          const hx = ax + (bx - ax) * p.t;
          const hy = ay + (by - ay) * p.t;
          const t0 = Math.max(0, p.t - 0.4);
          const tx = ax + (bx - ax) * t0;
          const ty = ay + (by - ay) * t0;
          const pdep = proj[p.b * 3 + 2];

          const grad = ctx.createLinearGradient(tx, ty, hx, hy);
          grad.addColorStop(0, "rgba(255,170,70,0)");
          grad.addColorStop(1, "rgba(255,225,170,0.95)");
          ctx.globalAlpha = 0.5 + 0.5 * pdep;
          ctx.strokeStyle = grad;
          ctx.beginPath();
          ctx.moveTo(tx, ty);
          ctx.lineTo(hx, hy);
          ctx.stroke();

          const hs = 10 + 10 * pdep;
          ctx.drawImage(glow, hx - hs / 2, hy - hs / 2, hs, hs);
        }
      }

      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";
    };

    const frame = (t) => {
      // Projects sets this once its white background covers the screen (and keeps it for the rest of the page)
      const covered = root.dataset.cover === "white";
      const y = window.scrollY;

      if (covered !== lastCovered) {
        lastCovered = covered;
        overlay.style.visibility = covered ? "hidden" : "visible"; // hide the black background
        seenY = -1;
        drawnY = -1;
      }

      if (covered) {
        // Idle: nothing is drawn, only the light-mode state is applied once
        if (seenY !== -2) {
          readScroll(true);
          seenY = -2;
        }
        last = t;
      } else {
        if (y !== seenY) {
          seenY = y;
          readScroll(false);
        }
        if (progress > 0) {
          // On phones, only redraw when the page moved, at most ~30 times a second
          const skip = lite && (y === drawnY || t - lastDraw < 33);
          if (!skip) {
            draw(t);
            drawnY = y;
            lastDraw = t;
          }
        } else {
          last = t;
        }
      }
      raf = requestAnimationFrame(frame);
    };

    resize();
    window.addEventListener("resize", resize);
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      root.classList.remove("reveal-dark");
      root.style.removeProperty("--reveal");
    };
  }, []);

  return (
    <div
      ref={overlayRef}
      aria-hidden="true"
      className="pointer-events-none fixed left-0 top-0 -z-10 w-screen bg-black"
      style={{
        height: "100lvh",
        clipPath: "circle(0px at 100% 100%)",
        willChange: "clip-path",
      }}
    >
      <canvas
        ref={canvasRef}
        className="absolute inset-0 h-full w-full"
        style={{ opacity: LATTICE_OPACITY }}
      />
    </div>
  );
}
