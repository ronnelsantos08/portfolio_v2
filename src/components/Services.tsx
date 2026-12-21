"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import styles from "./Services.module.css";

interface Service {
  name: string;
  desc: string;
  items: string[];
  cta: string;
  href: string;
}

// Main service first. Edit text, deliverables and links freely (4 to 6 services works best).
const services: Service[] = [
  {
    name: "Business Website",
    desc: "Build a professional website for your company to increase visibility and credibility.",
    items: ["Responsive design", "SEO-ready pages", "Contact and inquiry forms"],
    cta: "Start a project",
    href: "https://m.me/ronnel.santos08",
  },
  {
    name: "Personal Website",
    desc: "Showcase your portfolio, blog, or personal brand with a sleek and modern design.",
    items: ["Portfolio or blog", "Modern, sleek design", "Mobile-first layout"],
    cta: "Start a project",
    href: "https://m.me/ronnel.santos08",
  },
  {
    name: "Digital Product",
    desc: "I help clients design, develop, and optimize digital products that are functional, engaging, and scalable.",
    items: ["Product design", "Front-end development", "Performance optimization"],
    cta: "Start a project",
    href: "https://m.me/ronnel.santos08",
  },
  {
    name: "Freelancing Service",
    desc: "I offer a range of freelancing services to help businesses and individuals with their digital needs.",
    items: ["Websites and landing pages", "Logo and banner design", "Video editing"],
    cta: "Start a project",
    href: "https://m.me/ronnel.santos08",
  },
];

const GAP = 1000;       // distance between cards along the tunnel (px)
const RING_GAP = 500;   // distance between rings (px)
const INTRO = 650;      // the first card starts this far away and flies in
const SYMBOLS = "01#$%&*+<>?/\\|=~^";
const WARM = "rgba(255,214,170,";
const COOL = "rgba(216,180,254,";

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const smooth = (x: number) => x * x * (3 - 2 * x);
const pad = (i: number) => String(i).padStart(2, "0");

interface Star {
  ca: number; // cos of angle
  sa: number; // sin of angle
  r: number;  // radial position 0..1
  sp: number; // personal speed
  w: number;  // personal brightness
  warm: boolean;
}

const spawn = (s: Star, initial: boolean) => {
  const a = Math.random() * Math.PI * 2;
  s.ca = Math.cos(a);
  s.sa = Math.sin(a);
  s.r = initial ? Math.random() : Math.random() * 0.06; // respawn near the center
  s.sp = 0.5 + Math.random();
  s.w = 0.5 + Math.random() * 0.5;
  s.warm = Math.random() < 0.8;
};

/* Camera position for scroll progress p (0..1). Holds on each card, then eases to the next. */
const camFor = (p: number, n: number) => {
  const u = p * (n - 1);
  const i = Math.min(Math.floor(u), n - 2);
  const f = u - i;
  const g = smooth(clamp((f - 0.3) / 0.4, 0, 1)); // dwell 30% at each end of every segment
  const intro = INTRO * (1 - smooth(clamp(p / 0.1, 0, 1)));
  return (i + g) * GAP - intro;
};

export default function Services() {
  const trackRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const worldRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cardRefs = useRef<(HTMLElement | null)[]>([]);
  const ringRefs = useRef<(HTMLElement | null)[]>([]);
  const titleRefs = useRef<(HTMLElement | null)[]>([]);
  const descRefs = useRef<(HTMLElement | null)[]>([]);
  const btnRefs = useRef<(HTMLAnchorElement | null)[]>([]);
  const numRef = useRef<HTMLSpanElement>(null);
  const nameRef = useRef<HTMLSpanElement>(null);
  const fillRef = useRef<HTMLElement>(null);

  const n = services.length;
  const ringCount = (n - 1) * 2 + 5;

  useEffect(() => {
    const track = trackRef.current;
    const stage = stageRef.current;
    const world = worldRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    const numEl = numRef.current;
    const nameEl = nameRef.current;
    const fillEl = fillRef.current;
    if (!track || !stage || !world || !canvas || !ctx || !numEl || !nameEl || !fillEl) return;

    const cards = cardRefs.current as HTMLElement[];
    const rings = ringRefs.current as HTMLElement[];
    const titles = titleRefs.current as HTMLElement[];
    const descs = descRefs.current as HTMLElement[];
    const btns = btnRefs.current as HTMLAnchorElement[];

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const lite = window.innerWidth < 768; // phones: fewer stars, 30 fps, no blur
    const dpr = Math.min(window.devicePixelRatio || 1, lite ? 1 : 1.5);

    const stars: Star[] = Array.from({ length: lite ? 90 : 170 }, () => {
      const s: Star = { ca: 0, sa: 0, r: 0, sp: 0, w: 0, warm: true };
      spawn(s, true);
      return s;
    });

    const cardState = cards.map(() => ({ vis: false, blur: -1, lit: -1, active: false }));
    const ringState = rings.map(() => ({ vis: false }));

    let W = 0;
    let H = 0;
    let stageH = 0;
    let progress = 0;
    let cam = 0;
    let lastCam = 0;
    let lastT = 0;
    let raf = 0;
    let decodeIdx = -1;
    let decodeStart = 0;
    let decodeDone = true;
    let hudIdx = -1;
    let lastFill = -1;

    /* ---------- helpers ---------- */
    const readScroll = () => {
      const rect = track.getBoundingClientRect();
      progress = clamp(-rect.top / Math.max(1, rect.height - stageH), 0, 1);
    };

    const drawStars = (warp: number, animate: boolean) => {
      ctx.clearRect(0, 0, W, H);
      const cx = W / 2;
      const cy = H * 0.48; // same point as the perspective origin
      const R = Math.hypot(W, H) * 0.55;
      const k = 0.0035 + warp * 0.0008;
      const lenF = 0.012 + warp * 0.0026;
      ctx.lineCap = "round";
      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        if (animate) {
          s.r += k * s.sp * (0.35 + s.r * 1.5);
          if (s.r > 1) spawn(s, false);
        }
        const r1 = s.r;
        const r0 = Math.max(0, r1 - lenF * (0.4 + r1));
        const alpha = Math.min(1, 0.08 + r1 * 0.95) * s.w;
        ctx.strokeStyle = (s.warm ? WARM : COOL) + alpha.toFixed(2) + ")";
        ctx.lineWidth = 0.5 + r1 * 1.5;
        ctx.beginPath();
        ctx.moveTo(cx + s.ca * r0 * R, cy + s.sa * r0 * R);
        ctx.lineTo(cx + s.ca * r1 * R, cy + s.sa * r1 * R);
        ctx.stroke();
      }
    };

    const scramble = (real: string, shown: number) => {
      let out = real.slice(0, shown);
      for (let k = shown; k < real.length; k++) {
        out += real[k] === " " ? " " : SYMBOLS[(Math.random() * SYMBOLS.length) | 0];
      }
      return out;
    };

    const restore = (i: number) => {
      if (titles[i]) titles[i].textContent = services[i].name;
      if (descs[i]) descs[i].textContent = services[i].desc;
    };

    const resize = () => {
      W = stage.clientWidth;
      H = stage.clientHeight;
      stageH = H;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      readScroll();
      if (reduce) drawStars(0, false); // static stars for reduced motion
    };

    /* ---------- one frame ---------- */
    const render = (now: number, warp: number) => {
      world.style.transform = `translateZ(${cam.toFixed(1)}px)`;

      // Rings
      for (let k = 0; k < rings.length; k++) {
        const t = cam - k * RING_GAP;
        const o = clamp(t <= 0 ? Math.pow(Math.max(0, 1 + t / 2000), 2) : 1 - t / 500, 0, 1) * 0.9;
        const vis = o > 0.015;
        if (vis !== ringState[k].vis) {
          rings[k].style.visibility = vis ? "visible" : "hidden";
          ringState[k].vis = vis;
        }
        if (vis) {
          rings[k].style.opacity = o.toFixed(3);
          rings[k].style.transform = `translate3d(-50%,-50%,${-k * RING_GAP}px) rotateZ(${k * 23 + cam * 0.03}deg)`;
        }
      }

      // Cards
      for (let i = 0; i < cards.length; i++) {
        const el = cards[i];
        const s = cardState[i];
        const t = cam - i * GAP;
        const o = clamp(t <= 0 ? Math.pow(Math.max(0, 1 + t / 2000), 2) : 1 - t / 500, 0, 1);
        const vis = o > 0.015;
        if (vis !== s.vis) {
          el.style.visibility = vis ? "visible" : "hidden";
          s.vis = vis;
        }
        if (vis) {
          el.style.opacity = o.toFixed(3);
          const b = lite ? 0 : Math.round(clamp((-t - 80) / 450, 0, 4) * 4) / 4;
          if (b !== s.blur) {
            el.style.filter = b ? `blur(${b}px)` : "none";
            s.blur = b;
          }
          const lit = Math.round(Math.max(0, 1 - Math.abs(t) / 400) * 50) / 50;
          if (lit !== s.lit) {
            el.style.setProperty("--lit", String(lit));
            s.lit = lit;
          }
        }
        const active = t > -500 && t < 300;
        if (active !== s.active) {
          el.classList.toggle(styles.active, active);
          btns[i].tabIndex = active ? 0 : -1;
          s.active = active;
        }
      }

      // Decode effect for the card that just became active
      let act = -1;
      for (let i = 0; i < n; i++) if (Math.abs(cam - i * GAP) < 250) act = i;
      if (act !== decodeIdx) {
        if (decodeIdx >= 0) restore(decodeIdx);
        decodeIdx = act;
        decodeStart = now;
        decodeDone = act < 0 || reduce;
      }
      if (!decodeDone && act >= 0) {
        const prog = clamp((now - decodeStart) / 500, 0, 1);
        const sv = services[act];
        titles[act].textContent = scramble(sv.name, Math.floor(prog * sv.name.length));
        descs[act].textContent = scramble(sv.desc, Math.floor(prog * sv.desc.length));
        if (prog >= 1) {
          restore(act);
          decodeDone = true;
        }
      }

      // Star streaks
      if (!reduce) drawStars(warp, true);

      // HUD
      const near = clamp(Math.round(cam / GAP), 0, n - 1);
      if (near !== hudIdx) {
        numEl.textContent = pad(near + 1);
        nameEl.textContent = services[near].name;
        hudIdx = near;
      }
      const fill = Math.round(clamp(cam / ((n - 1) * GAP), 0, 1) * 1000) / 1000;
      if (fill !== lastFill) {
        fillEl.style.transform = `scaleX(${fill})`;
        lastFill = fill;
      }
    };

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      if (lite && now - lastT < 33) return;
      const dt = Math.min((now - lastT) / 1000, 0.1);
      lastT = now;
      const target = camFor(progress, n);
      // frame-rate independent version of "lerp by 0.08 per frame"
      cam = reduce ? target : cam + (target - cam) * (1 - Math.pow(0.92, dt * 60));
      const warp = Math.min(60, Math.abs(cam - lastCam));
      lastCam = cam;
      render(now, warp);
    };

    /* ---------- start / stop ---------- */
    resize();
    cam = lastCam = camFor(progress, n);
    render(performance.now(), 0);

    // Only run while the section is on screen
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          if (!raf) {
            lastT = performance.now();
            raf = requestAnimationFrame(frame);
          }
        } else {
          cancelAnimationFrame(raf);
          raf = 0;
        }
      },
      { rootMargin: "120px 0px" }
    );
    io.observe(track);

    window.addEventListener("scroll", readScroll, { passive: true });
    window.addEventListener("resize", resize);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener("scroll", readScroll);
      window.removeEventListener("resize", resize);
      for (let i = 0; i < n; i++) restore(i);
    };
  }, [n]);

  return (
    <section id="services" aria-label="Services" className="keep-color w-full">
      <div className={styles.root}>
        {/* About 120vh of scrolling per service */}
        <div ref={trackRef} className={styles.track} style={{ height: `${n * 120}vh` }}>
          <div ref={stageRef} className={styles.stage}>
            <canvas ref={canvasRef} className={styles.stars} aria-hidden="true" />

            <div ref={worldRef} className={styles.world}>
              {/* Rings every 500px along the tunnel */}
              {Array.from({ length: ringCount }, (_, k) => (
                <div
                  key={`ring-${k}`}
                  ref={(el) => {
                    ringRefs.current[k] = el;
                  }}
                  className={`${styles.ring} ${k % 2 ? styles.alt : ""}`}
                  style={
                    {
                      "--d": k % 2 ? "min(112vmin, 1250px)" : "min(74vmin, 860px)",
                      transform: `translate3d(-50%,-50%,${-k * RING_GAP}px) rotateZ(${k * 23}deg)`,
                    } as CSSProperties
                  }
                  aria-hidden="true"
                >
                  <i />
                </div>
              ))}

              {/* Cards at -i * 1000px */}
              {services.map((s, i) => (
                <article
                  key={s.name}
                  ref={(el) => {
                    cardRefs.current[i] = el;
                  }}
                  className={`${styles.card} ${i % 2 ? styles.odd : ""}`}
                  style={{ "--z": `${-i * GAP}px` } as CSSProperties}
                >
                  <span className={styles.idx}>
                    {pad(i + 1)} / {pad(n)}
                  </span>
                  <h3 className={`${styles.title} font-russo`}>
                    <span className={styles.sr}>{s.name}</span>
                    <span
                      aria-hidden="true"
                      ref={(el) => {
                        titleRefs.current[i] = el;
                      }}
                    >
                      {s.name}
                    </span>
                  </h3>
                  <p className={styles.desc}>
                    <span className={styles.sr}>{s.desc}</span>
                    <span
                      aria-hidden="true"
                      ref={(el) => {
                        descRefs.current[i] = el;
                      }}
                    >
                      {s.desc}
                    </span>
                  </p>
                  <ul className={styles.chips}>
                    {s.items.map((it) => (
                      <li key={it}>{it}</li>
                    ))}
                  </ul>
                  <a
                    ref={(el) => {
                      btnRefs.current[i] = el;
                    }}
                    className={styles.btn}
                    href={s.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    tabIndex={-1}
                  >
                    {s.cta} ↗
                  </a>
                </article>
              ))}
            </div>

            <div className={styles.vignette} aria-hidden="true" />

            <div className={styles.head}>
              <span className={styles.kicker}>◢ Services</span>
              <h2 className={`${styles.h} font-russo`}>What I offer</h2>
            </div>

            <div className={styles.hud} aria-hidden="true">
              <span className={styles.hudLabel}>SERVICE</span>
              <span ref={numRef} className={`${styles.hudNum} font-russo`}>
                01
              </span>
              <span ref={nameRef} className={styles.hudName}>
                {services[0].name}
              </span>
              <span className={styles.hudBar}>
                <i ref={fillRef} />
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}