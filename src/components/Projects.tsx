"use client";

import { forwardRef, useEffect, useRef, useState } from "react";
import styles from "./Projects.module.css";

type Category =
  | "Business Website"
  | "Digital Invitation"
  | "Portfolio Website"
  | "Digital Product";

interface Project {
  category: Category;
  name: string;
  url: string;
}

interface PanelInfo {
  kicker: string;
  title: string;
  text: string;
  tags: string[];
  url: string;
}

// Screenshot files (in /public/projects). Change the extension here if you convert them to WebP.
const TABLET_IMG = "/projects/pakngo.png";
const PHONE_IMG = "/projects/jcstudio.png";

const categories: Category[] = [
  "Business Website",
  "Digital Invitation",
  "Portfolio Website",
  "Digital Product",
];

const projects: Project[] = [
  { category: "Business Website", name: "The JC Studios", url: "https://thejcstudios.com" },
  { category: "Business Website", name: "Pak and Go Restoration", url: "https://pakngo.com/" },
  { category: "Business Website", name: "D1 Skin Care", url: "https://codechallenge-xi.vercel.app/" },
  { category: "Business Website", name: "T&G Travelers", url: "#" },
  { category: "Digital Invitation", name: "Wedding", url: "https://ourwedding-2rr6.vercel.app/" },
  { category: "Digital Invitation", name: "JC Wedding", url: "https://jcwedding.thejcstudios.com" },
  { category: "Digital Invitation", name: "Deanne and Ulysses", url: "http://ulyssesdeanne.thejcstudios.com/" },
  { category: "Digital Invitation", name: "Julian and Christine", url: "https://jcwedding.thejcstudios.com/" },
  { category: "Digital Invitation", name: "Tristan and Mara", url: "https://tmwedding.thejcstudios.com/" },
  { category: "Digital Invitation", name: "Shen and Miel", url: "https://shenmiel.thejcstudios.com/" },
  { category: "Portfolio Website", name: "JC Portfolio", url: "/" },
  { category: "Portfolio Website", name: "Emerson Portfolio", url: "/" },
  { category: "Digital Product", name: "Logo and Banners", url: "/" },
  { category: "Digital Product", name: "Video Editing", url: "/" },
];

// Featured projects shown beside the device
const TABLET_INFO: PanelInfo = {
  kicker: "PROJECT 01 · BUSINESS WEBSITE",
  title: "Pak and Go Restoration",
  text: "A clean, professional website for a restoration business, built to build trust quickly and make it easy for customers to get in touch.",
  tags: ["Responsive", "Business website", "SEO"],
  url: "https://pakngo.com/",
};

const PHONE_INFO: PanelInfo = {
  kicker: "PROJECT 02 · BUSINESS WEBSITE",
  title: "The JC Studios",
  text: "Professional website designed for photo and video studios. It showcases creativity and quality, with a focus on visual storytelling.",
  tags: ["React", "Vite", "TypeScript", "Contentful", "SEO", "Vercel"],
  url: "https://thejcstudios.com",
};

const STEPS = ["01 Tablet", "02 Flip", "03 Details", "04 Archive"];

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const seg = (p: number, a: number, b: number) => clamp((p - a) / (b - a), 0, 1);
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
const easeInOut = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

/* Soft smoke texture, generated once. The left edge fades to nothing, the right edge is solid
   white, and the boundary between them is broken up by stretched noise so it looks like wisps. */
function makeSmoke(): string {
  const W = 224;
  const H = 140;
  const cv = document.createElement("canvas");
  cv.width = W;
  cv.height = H;
  const g = cv.getContext("2d");
  if (!g) return "";
  const img = g.createImageData(W, H);
  const data = img.data;

  const hash = (x: number, y: number) => {
    const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
    return s - Math.floor(s);
  };
  const sm = (t: number) => t * t * (3 - 2 * t);
  const noise = (x: number, y: number) => {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const xf = sm(x - xi);
    const yf = sm(y - yi);
    const a = hash(xi, yi);
    const b = hash(xi + 1, yi);
    const c2 = hash(xi, yi + 1);
    const d2 = hash(xi + 1, yi + 1);
    return a + (b - a) * xf + (c2 - a) * yf + (a - b - c2 + d2) * xf * yf;
  };
  const fbm = (x: number, y: number) => {
    let v = 0;
    let amp = 0.5;
    let f = 1;
    for (let o = 0; o < 4; o++) {
      v += amp * noise(x * f, y * f);
      f *= 2;
      amp *= 0.5;
    }
    return v;
  };

  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const xn = x / (W - 1);
      const n = fbm(x / 55, y / 13); // stretched sideways, so the wisps run horizontally
      let a = clamp(xn * 1.5 + (n - 0.5) * 1.1 - 0.25, 0, 1);
      a = sm(a);
      a = Math.max(a, sm(clamp((xn - 0.8) / 0.2, 0, 1))); // solid white at the right edge
      a *= sm(clamp(xn / 0.2, 0, 1));                     // nothing at the left edge
      const i = (y * W + x) * 4;
      data[i] = 255;
      data[i + 1] = 160 + 95 * a; // warm orange wisps that turn white as they thicken
      data[i + 2] = 70 + 185 * a;
      data[i + 3] = 255 * a;
    }
  }
  g.putImageData(img, 0, 0);
  return cv.toDataURL("image/png");
}

/* ---------- Details panel (left or right) ---------- */
const DetailPanel = forwardRef<HTMLElement, { info: PanelInfo; side: "left" | "right" }>(
  function DetailPanel({ info, side }, ref) {
    return (
      <aside
        ref={ref}
        className={`${styles.panel} ${side === "left" ? styles.panelL : ""}`}
      >
        <span className={`${styles.k} ${styles.mono}`}>{info.kicker}</span>
        <h2 className="font-russo">{info.title}</h2>
        <p>{info.text}</p>
        <ul className={styles.chips}>
          {info.tags.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
        <a className={styles.cta} href={info.url} target="_blank" rel="noopener noreferrer">
          See live site ↗
        </a>
      </aside>
    );
  }
);

/* ---------- Archive card ---------- */
function ProjectCard({ project, index }: { project: Project; index: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);
  const [settled, setSettled] = useState(false);
  const live = /^https?:/.test(project.url);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setShown(true);
      setSettled(true);
      return;
    }
    let timer: ReturnType<typeof setTimeout>;
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries[0].isIntersecting) return;
        setShown(true);
        timer = setTimeout(() => setSettled(true), 1000); // drop the stagger delay so hover feels instant
        io.disconnect();
      },
      { threshold: 0.15 }
    );
    io.observe(el);
    return () => {
      io.disconnect();
      clearTimeout(timer);
    };
  }, []);

  const body = (
    <>
      <span className={`${styles.n} ${styles.mono}`}>{String(index + 1).padStart(2, "0")}</span>
      <span className={styles.nm}>{project.name}</span>
      <span className={styles.ct}>{project.category}</span>
      <span className={`${styles.st} ${live ? styles.live : ""}`}>
        {live ? "Visit live ↗" : "Link coming soon"}
      </span>
    </>
  );

  return (
    <div
      ref={ref}
      className={`${styles.pc} ${shown ? styles.shown : ""}`}
      style={{ transitionDelay: settled ? "0s" : `${(index % 4) * 90}ms` }}
    >
      {live ? (
        <a href={project.url} target="_blank" rel="noopener noreferrer" className={styles.pcInner}>
          {body}
        </a>
      ) : (
        <div className={styles.pcInner}>{body}</div>
      )}
    </div>
  );
}

/* ---------- Section ---------- */
export default function Projects() {
  const [filter, setFilter] = useState<"all" | Category>("all");

  const storyRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const wipeRef = useRef<HTMLDivElement>(null);
  const smokeRef = useRef<HTMLDivElement>(null);
  const fxRef = useRef<HTMLDivElement>(null);
  const tabRef = useRef<HTMLDivElement>(null);
  const phoRef = useRef<HTMLDivElement>(null);
  const tabScreenRef = useRef<HTMLDivElement>(null);
  const phoScreenRef = useRef<HTMLDivElement>(null);
  const tabImgRef = useRef<HTMLImageElement>(null);
  const phoImgRef = useRef<HTMLImageElement>(null);
  const panelLRef = useRef<HTMLElement>(null);
  const panelRRef = useRef<HTMLElement>(null);
  const hintRef = useRef<HTMLSpanElement>(null);
  const endRef = useRef<HTMLSpanElement>(null);
  const barRef = useRef<HTMLElement>(null);
  const pctRef = useRef<HTMLSpanElement>(null);
  const stepsRef = useRef<HTMLOListElement>(null);

  // Build the smoke texture once
  useEffect(() => {
    if (smokeRef.current) smokeRef.current.style.backgroundImage = `url(${makeSmoke()})`;
  }, []);

  useEffect(() => {
    const story = storyRef.current;
    const stage = stageRef.current;
    const wipe = wipeRef.current;
    const fx = fxRef.current;
    const tab = tabRef.current;
    const pho = phoRef.current;
    const tabScreen = tabScreenRef.current;
    const phoScreen = phoScreenRef.current;
    const tabImg = tabImgRef.current;
    const phoImg = phoImgRef.current;
    const panelL = panelLRef.current;
    const panelR = panelRRef.current;
    const hint = hintRef.current;
    const end = endRef.current;
    const bar = barRef.current;
    const pct = pctRef.current;
    const stepsEl = stepsRef.current;
    if (!story || !stage || !wipe || !fx || !tab || !pho || !tabScreen || !phoScreen || !tabImg || !phoImg || !panelL || !panelR || !hint || !end || !bar || !pct || !stepsEl) return;

    const root = document.documentElement;
    const spin = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 1;

    let ticking = false;
    let lastStep = -1;
    let lastLight = false;
    let lastCover = false;
    let lastPct = -1;
    let lastOut = -1;
    let tabExtra = 0;
    let phoExtra = 0;

    // Measured once (and on resize / image load), never inside the scroll frame,
    // so scrolling never forces a layout. offsetHeight ignores transforms.
    const measure = () => {
      tabExtra = Math.max(0, tabImg.offsetHeight - tabScreen.clientHeight);
      phoExtra = Math.max(0, phoImg.offsetHeight - phoScreen.clientHeight);
    };

    const update = () => {
      ticking = false;
      const vh = window.innerHeight;
      const vw = window.innerWidth;
      const narrow = vw < 760;
      const r = story.getBoundingClientRect();
      const p = clamp(-r.top / (r.height - vh), 0, 1);

      /* ---- One device: tablet spins in, settles on the right, then flips
             into a phone while travelling to the left ---- */
      const t1 = easeOut(seg(p, 0, 0.2));            // tablet spins in and slows down
      const sh = easeInOut(seg(p, 0.18, 0.28));      // tablet slides right and shrinks
      const f = easeInOut(seg(p, 0.46, 0.7));        // flip: tablet -> phone
      const hold = seg(p, 0.2, 0.46);
      const holdP = seg(p, 0.72, 0.93);

      // Shared path: right side (tablet) -> left side (phone)
      const x0 = narrow ? 0 : sh * vw * 0.17;
      const y0 = narrow ? -sh * vh * 0.22 : 0;
      const x1 = narrow ? 0 : -vw * 0.24;
      const y1 = narrow ? -vh * 0.2 : 0;
      const x = x0 + (x1 - x0) * f;
      const y = y0 + (y1 - y0) * f - Math.sin(f * Math.PI) * vh * 0.03;
      const lift = Math.sin(f * Math.PI) * 140; // swings toward the camera mid-flip

      // One angle drives both faces: tablet at A, phone at A - 180
      const tabBase = (1 - t1) * 540 * spin - 12 + Math.sin(hold * Math.PI * 1.5) * 9 * spin;
      const A = tabBase * (1 - f) + 196 * f; // ends at 196 = phone resting at +16
      const tiltP = Math.sin(holdP * Math.PI * 1.5) * 7 * spin;
      const rx = 8 - 2 * f;

      const tabOn = f === 0 ? t1 > 0.01 : A < 90;
      const phoOn = f > 0 && A >= 90;

      tab.style.visibility = tabOn ? "visible" : "hidden";
      pho.style.visibility = phoOn ? "visible" : "hidden";

      if (tabOn) {
        const tScale = (0.45 + 0.55 * t1) * (1 - sh * (narrow ? 0.14 : 0.22));
        tab.style.opacity = String(clamp(t1 * 2.5, 0, 1));
        tab.style.transform = `translate(-50%,-50%) translate3d(${x}px,${y}px,${-700 * (1 - t1) + lift}px) rotateX(${rx - Math.sin(hold * Math.PI) * 5 * spin * (1 - f)}deg) rotateY(${A}deg) scale(${tScale})`;
      }
      if (phoOn) {
        const pScale = (narrow ? 0.78 : 1) * 0.92;
        pho.style.opacity = "1";
        pho.style.transform = `translate(-50%,-50%) translate3d(${x}px,${y}px,${lift}px) rotateX(${rx + Math.sin(holdP * Math.PI) * 4 * spin}deg) rotateY(${A - 180 + tiltP}deg) scale(${pScale})`;
      }

      /* Screenshots scroll top to bottom while their device is on screen */
      tabImg.style.transform = `translate3d(0,${-tabExtra * easeInOut(seg(p, 0.1, 0.46))}px,0)`;
      phoImg.style.transform = `translate3d(0,${-phoExtra * easeInOut(seg(p, 0.7, 0.92))}px,0)`;

      /* ---- Smoke swipe from the right, following the device ----
         The wipe is 180% of the stage wide: an 80% smoke band followed by 100% solid white. */
      const w = easeInOut(seg(p, 0.5, 0.72));
      wipe.style.visibility = w > 0.001 ? "visible" : "hidden";
      wipe.style.transform = `translate3d(${55.56 - 100 * w}%,0,0)`;

      const light = w > 0.6;
      if (light !== lastLight) {
        stage.classList.toggle(styles.light, light);
        lastLight = light;
      }

      // Once white covers the screen, tell the rest of the page: the black circle hides,
      // the lattice stops drawing and the remaining sections switch to white.
      // It stays on for everything below Projects and turns off again when you scroll back up.
      const cover = w > 0.98;
      if (cover !== lastCover) {
        if (cover) root.dataset.cover = "white";
        else delete root.dataset.cover;
        lastCover = cover;
      }

      panelL.classList.toggle(styles.on, p > 0.24 && p < 0.46);
      panelR.classList.toggle(styles.on, p > 0.74 && p < 0.93);

      const out = easeInOut(seg(p, 0.9, 1));
      if (out !== lastOut) {
        fx.style.opacity = String(1 - out);
        fx.style.transform = `translateY(${-out * 8}vh)`;
        lastOut = out;
      }

      hint.classList.toggle(styles.gone, p >= 0.03);
      end.style.opacity = p > 0.92 ? "1" : "0";
      bar.style.transform = `scaleX(${p})`;
      const n = Math.round(p * 100);
      if (n !== lastPct) {
        pct.textContent = String(n).padStart(3, "0");
        lastPct = n;
      }

      const si = p < 0.46 ? 0 : p < 0.72 ? 1 : p < 0.9 ? 2 : 3;
      if (si !== lastStep) {
        Array.from(stepsEl.children).forEach((li, i) => li.classList.toggle(styles.on, i === si));
        lastStep = si;
      }
    };

    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    };
    const onResize = () => {
      measure();
      onScroll();
    };
    const onLoad = () => {
      measure();
      onScroll();
    };

    tabImg.addEventListener("load", onLoad);
    phoImg.addEventListener("load", onLoad);
    measure();
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    return () => {
      tabImg.removeEventListener("load", onLoad);
      phoImg.removeEventListener("load", onLoad);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      delete root.dataset.cover;
    };
  }, []);

  const visible = filter === "all" ? projects : projects.filter((p) => p.category === filter);

  return (
    <section id="projects" className="keep-color w-full">
      <div className={styles.root}>
        {/* ---------- Scroll story ---------- */}
        <div ref={storyRef} className={styles.story}>
          <div ref={stageRef} className={styles.stage}>
            <div ref={wipeRef} className={styles.wipe}>
              <div ref={smokeRef} className={styles.smoke} />
              <div className={styles.solid} />
            </div>
            <div className={styles.frame} />

            <header className={`${styles.hud} ${styles.mono}`}>
              <span>◢ Portfolio // Projects</span>
              <ol ref={stepsRef} className={styles.steps}>
                {STEPS.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ol>
            </header>

            <div ref={fxRef} className={styles.fx}>
              {/* Tablet: Pak and Go (flips into the phone) */}
              <div ref={tabRef} className={`${styles.dev} ${styles.tablet}`} aria-hidden="true">
                <div className={styles.face}>
                  <div ref={tabScreenRef} className={styles.screen}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      ref={tabImgRef}
                      className={styles.shot}
                      src={TABLET_IMG}
                      alt=""
                      decoding="async"
                      draggable={false}
                    />
                    <div className={styles.glare} />
                  </div>
                </div>
                <div className={styles.back} />
              </div>

              {/* Phone: The JC Studios */}
              <div ref={phoRef} className={`${styles.dev} ${styles.phone}`} aria-hidden="true">
                <div className={styles.face}>
                  <div className={styles.notch} />
                  <div ref={phoScreenRef} className={styles.screen}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      ref={phoImgRef}
                      className={styles.shot}
                      src={PHONE_IMG}
                      alt=""
                      decoding="async"
                      draggable={false}
                    />
                    <div className={styles.glare} />
                  </div>
                </div>
              </div>

              <DetailPanel ref={panelLRef} info={TABLET_INFO} side="left" />
              <DetailPanel ref={panelRRef} info={PHONE_INFO} side="right" />
            </div>

            <span ref={hintRef} className={`${styles.hint} ${styles.mono}`}>Scroll ▾</span>
            <span ref={endRef} className={`${styles.end} ${styles.mono}`} style={{ opacity: 0 }}>
              All projects ↓
            </span>
            <span ref={pctRef} className={`${styles.pct} ${styles.mono}`}>000</span>
            <div className={styles.bar}>
              <i ref={barRef} />
            </div>
          </div>
        </div>

        {/* ---------- All projects (on the white page background) ---------- */}
        <div className={styles.archiveWrap}>
          <div className={styles.archive}>
            <h2 className="font-russo">All projects</h2>
            <p className={styles.lead}>
              {projects.length} projects across websites, invitations, portfolios and digital products.
            </p>

            <div className={styles.filters} role="group" aria-label="Filter projects">
              {(["all", ...categories] as const).map((key) => {
                const n = key === "all" ? projects.length : projects.filter((p) => p.category === key).length;
                return (
                  <button
                    key={key}
                    type="button"
                    className={styles.fbtn}
                    aria-pressed={filter === key}
                    onClick={() => setFilter(key)}
                  >
                    {key === "all" ? "All" : key}
                    <span className={styles.fn}>{n}</span>
                  </button>
                );
              })}
            </div>
            <p className={styles.count} aria-live="polite">
              Showing {visible.length} project{visible.length === 1 ? "" : "s"}
            </p>

            <div className={styles.grid}>
              {visible.map((p, i) => (
                <ProjectCard key={p.name} project={p} index={i} />
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}