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

// Featured projects shown beside the devices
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

const STEPS = ["01 Tablet", "02 Mobile", "03 Details", "04 Archive"];

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const seg = (p: number, a: number, b: number) => clamp((p - a) / (b - a), 0, 1);
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
const easeInOut = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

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

  useEffect(() => {
    const story = storyRef.current;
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
    if (!story || !fx || !tab || !pho || !tabScreen || !phoScreen || !tabImg || !phoImg || !panelL || !panelR || !hint || !end || !bar || !pct || !stepsEl) return;

    const spin = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 1;
    let ticking = false;
    let lastStep = -1;

    /* Pan a tall screenshot inside its screen. k = 0 shows the top, k = 1 the bottom.
       offsetHeight / clientHeight ignore the 3D transforms, so this stays accurate. */
    const pan = (img: HTMLImageElement, screen: HTMLElement, k: number) => {
      const extra = Math.max(0, img.offsetHeight - screen.clientHeight);
      img.style.transform = `translate3d(0,${-extra * k}px,0)`;
    };

    const update = () => {
      ticking = false;
      const vh = window.innerHeight;
      const vw = window.innerWidth;
      const narrow = vw < 760;
      const r = story.getBoundingClientRect();
      const p = clamp(-r.top / (r.height - vh), 0, 1);

      /* Tablet: spins in fast, slows to a stop, slides right to make room
         for the left panel, keeps tilting gently, then drops away */
      const t1 = easeOut(seg(p, 0, 0.22));
      const sh = easeInOut(seg(p, 0.2, 0.3));
      const ex = easeInOut(seg(p, 0.42, 0.56));
      const hold = seg(p, 0.18, 0.44);
      const tRy = (1 - t1) * 540 * spin - 12 + Math.sin(hold * Math.PI * 1.5) * 9 * spin;
      const tRx = 8 + ex * 40 - Math.sin(hold * Math.PI) * 5 * spin;
      const tx = narrow ? 0 : sh * vw * 0.17;
      const ty = ex * vh * 1.2 + (narrow ? -sh * vh * 0.22 : 0);
      const tScale = (0.45 + 0.55 * t1) * (1 - sh * (narrow ? 0.14 : 0.22));
      tab.style.opacity = String(clamp(t1 * 2.5, 0, 1) * (1 - ex * 0.5));
      tab.style.transform = `translate(-50%,-50%) translate3d(${tx}px,${ty}px,${-700 * (1 - t1)}px) rotateX(${tRx}deg) rotateY(${tRy}deg) scale(${tScale})`;
      tab.style.setProperty("--gx", String(clamp(tRy, -60, 60) * 1.5));
      tab.style.setProperty("--z", String(1 + 0.12 * easeInOut(seg(p, 0.2, 0.42))));

      /* Phone: rises, spins slowly to rest, swings left (up on small screens),
         then keeps tilting gently */
      const rise = easeInOut(seg(p, 0.46, 0.62));
      const t4 = easeOut(seg(p, 0.46, 0.68));
      const mv = easeInOut(seg(p, 0.68, 0.8));
      const holdP = seg(p, 0.8, 0.93);
      const pRy = (1 - t4) * -540 * spin - 16 + 32 * mv + Math.sin(holdP * Math.PI * 1.5) * 7 * spin;
      const pRx = 6 + Math.sin(holdP * Math.PI) * 4 * spin;
      const base = (0.7 + 0.3 * rise) * (1 - mv * 0.1) * (narrow ? 0.78 : 1);
      const px = narrow ? 0 : -mv * vw * 0.24;
      const py = (1 - rise) * vh + (narrow ? -mv * vh * 0.2 : 0);
      pho.style.opacity = String(seg(p, 0.46, 0.52));
      pho.style.transform = `translate(-50%,-50%) translate3d(${px}px,${py}px,0) rotateX(${pRx}deg) rotateY(${pRy}deg) scale(${base})`;
      pho.style.setProperty("--gx", String(clamp(pRy, -60, 60) * 1.5));
      pho.style.setProperty("--z", String(1 + 0.08 * mv));

      /* Screenshots scroll top to bottom while their device is on screen */
      pan(tabImg, tabScreen, easeInOut(seg(p, 0.1, 0.5)));
      pan(phoImg, phoScreen, easeInOut(seg(p, 0.56, 0.92)));

      panelL.classList.toggle(styles.on, p > 0.24 && p < 0.42);
      panelR.classList.toggle(styles.on, p > 0.72 && p < 0.93);

      const out = easeInOut(seg(p, 0.88, 1));
      fx.style.opacity = String(1 - out);
      fx.style.transform = `translateY(${-out * 8}vh)`;

      hint.classList.toggle(styles.gone, p >= 0.03);
      end.style.opacity = p > 0.92 ? "1" : "0";
      bar.style.width = `${p * 100}%`;
      pct.textContent = String(Math.round(p * 100)).padStart(3, "0");

      const si = p < 0.42 ? 0 : p < 0.7 ? 1 : p < 0.9 ? 2 : 3;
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

    // Image height is unknown until it loads, so re-run the layout math then
    tabImg.addEventListener("load", onScroll);
    phoImg.addEventListener("load", onScroll);

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      tabImg.removeEventListener("load", onScroll);
      phoImg.removeEventListener("load", onScroll);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  const visible = filter === "all" ? projects : projects.filter((p) => p.category === filter);

  return (
    <section id="projects" className="keep-color w-full">
      <div className={styles.root}>
        {/* ---------- Scroll story ---------- */}
        <div ref={storyRef} className={styles.story}>
          <div ref={stageRef} className={styles.stage}>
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
              {/* Tablet: Pak and Go */}
              <div ref={tabRef} className={`${styles.dev} ${styles.tablet}`} aria-hidden="true">
                <div className={styles.face}>
                  <div ref={tabScreenRef} className={styles.screen}>
                    <div className={styles.zoom}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        ref={tabImgRef}
                        className={styles.shot}
                        src="/projects/pakngo.png"
                        alt=""
                        decoding="async"
                        draggable={false}
                      />
                    </div>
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
                    <div className={styles.zoom}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        ref={phoImgRef}
                        className={styles.shot}
                        src="/projects/jcstudio.png"
                        alt=""
                        decoding="async"
                        draggable={false}
                      />
                    </div>
                    <div className={styles.glare} />
                  </div>
                </div>
                <div className={styles.back} />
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

        {/* ---------- All projects ---------- */}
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
    </section>
  );
}