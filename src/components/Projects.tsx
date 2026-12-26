"use client";

import { forwardRef, useEffect, useRef, useState } from "react";
import styles from "./Projects.module.css";
import { Russo_One } from "next/font/google";
const Russo = Russo_One({ weight: "400", subsets: ["latin"] });
type Category =
  | "Business Website"
  | "Digital Invitation"
  | "Portfolio Website"
  | "Digital Product";

type FilterKey = "all" | Category;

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

// The first project is the one shown on the phone. The other 13 form the ring.

const projects: Project[] = [
  { category: "Business Website", name: "The JC Studios", url: "https://thejcstudios.com" },
  { category: "Business Website", name: "Pak and Go Restoration", url: "https://pakngo.com/" },
  { category: "Business Website", name: "D1 Skin Care", url: "https://codechallenge-xi.vercel.app/" },
  { category: "Business Website", name: "T&G Travelers", url: "#" },

  { category: "Digital Invitation", name: "Wedding Digital Invitation", url: "https://ourwedding-2rr6.vercel.app/" },
  { category: "Digital Invitation", name: "JC Wedding Digital Invitation", url: "https://jcwedding.thejcstudios.com" },
  { category: "Digital Invitation", name: "Deanne & Ulysses Wedding Invitation", url: "http://ulyssesdeanne.thejcstudios.com/" },
  { category: "Digital Invitation", name: "Julian & Christine Wedding Invitation", url: "https://jcwedding.thejcstudios.com/" },
  { category: "Digital Invitation", name: "Tristan & Mara Wedding Invitation", url: "https://tmwedding.thejcstudios.com/" },
  { category: "Digital Invitation", name: "Shen & Miel Wedding Invitation", url: "https://shenmiel.thejcstudios.com/" },
  { category: "Digital Invitation", name: "Rustic Wedding Invitation", url: "https://webworks-invitation.my.canva.site/rustic-theme" },
  { category: "Digital Invitation", name: "Old Rose Wedding Invitation", url: "https://webworks-invitation.my.canva.site/old-rose" },
  { category: "Digital Invitation", name: "Ocean Wedding Invitation", url: "https://webworks-invitation.my.canva.site/our-wedding" },
  { category: "Digital Invitation", name: "Burgundy Wedding Invitation", url: "https://webworks-invitation.my.canva.site/burgundy-brush" },
  { category: "Digital Invitation", name: "Minimalist Wedding Invitation", url: "https://webworks-invitation.my.canva.site/minimalist" },
  { category: "Digital Invitation", name: "Black and Gold Wedding Invitation", url: "https://webworks-invitation.my.canva.site/gold-black" },

  { category: "Portfolio Website", name: "JC Portfolio Website", url: "/" },
  { category: "Portfolio Website", name: "Emerson Portfolio Website", url: "/" },
  { category: "Digital Product", name: "Logo and Banner Designs", url: "/" },
  { category: "Digital Product", name: "Video Editing Projects", url: "/" },
];

const RING = projects.length - 1; // 13 cards orbit the phone
const BASE_VH = 840;  // scroll length of the original story (vh)
const EXTRA_VH = 560; // extra scroll after the grid: cards -> particles -> email form
const PARTICLE_STEP_DESKTOP = 3; // particle spacing in px: smaller = many more, finer particles (2 is extreme)
const PARTICLE_STEP_PHONE = 4;   // phones use a bigger step to stay smooth
// Free form-to-email service (web3forms.com). Put your access key in .env.local as NEXT_PUBLIC_WEB3FORMS_KEY.
// Without a key the form falls back to opening the visitor's mail app.
const WEB3FORMS_KEY = "7d960e6d-d2a9-46dd-ada8-7eefaf9efd21";
const RING_TILT = 20; // how far the phone and ring roll together (degrees): left side down, right side up
const GAP = 12;
const BOTTOM_PAD = 28; // space kept free at the bottom of the screen (px)
const FORM_GAP = 56;   // space between the end of the project list and the email form (px)
const END_AT = 0.84;   // the section ends once the form is built (share of EXTRA_VH): scrolling then carries on to the next section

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

const STEPS = ["Tablet", "Mobile", "More", "Archive"];

// Rounded-rect path that also works where ctx.roundRect is missing
const rr = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number | number[]) => {
  g.beginPath();
  if (typeof g.roundRect === "function") g.roundRect(x, y, w, h, r);
  else g.rect(x, y, w, h);
};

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

/* ---------- Project folder: orbits the phone, then settles into the list ---------- */
function RingCard({
  project,
  index,
  setRef,
}: {
  project: Project;
  index: number;
  setRef: (el: HTMLElement | null) => void;
}) {
  const live = /^https?:/.test(project.url);
  const body = (
    <>
      <div className={styles.cf}>
        <span className={styles.fBack} aria-hidden="true"><i /></span>
        <span className={styles.fPaper} aria-hidden="true" />
        <span className={styles.fFront} aria-hidden="true"><i /></span>
        <span className={styles.fTab} aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
        <div className={styles.fText}>
          <span className={styles.fMeta}>{project.category}</span>
          <h3 className={styles.fName}>{project.name}</h3>
          <span className={styles.fStatus}>{live ? "Visit live ↗" : "Link coming soon"}</span>
        </div>
      </div>
      <div className={styles.cb} />
    </>
  );

  return live ? (
    <a ref={setRef} href={project.url} target="_blank" rel="noopener noreferrer" className={styles.card}>
      {body}
    </a>
  ) : (
    <div ref={setRef} className={styles.card}>
      {body}
    </div>
  );
}

/* Stacked slices that give a device its thickness */
function Edges() {
  return (
    <div className={styles.edges} aria-hidden="true">
      {Array.from({ length: 9 }, (_, i) => (
        <i key={i} style={{ "--i": i } as React.CSSProperties} />
      ))}
    </div>
  );
}

/* ---------- Section ---------- */
export default function Projects() {
  const [filter, setFilter] = useState<FilterKey>("all");
  const [errs, setErrs] = useState({ name: "", email: "", msg: "" });
  const [sent, setSent] = useState(false);
  const [sentVia, setSentVia] = useState<"api" | "mail">("api");
  const [sending, setSending] = useState(false);
  const [fail, setFail] = useState("");
  const designRef = useRef<HTMLDivElement>(null);
  const storyRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const wipeRef = useRef<HTMLDivElement>(null);
  const smokeRef = useRef<HTMLDivElement>(null);
  const fxRef = useRef<HTMLDivElement>(null);
  const worldRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const tabRef = useRef<HTMLDivElement>(null);
  const phoRef = useRef<HTMLDivElement>(null);
  const tabScreenRef = useRef<HTMLDivElement>(null);
  const phoScreenRef = useRef<HTMLDivElement>(null);
  const tabImgRef = useRef<HTMLImageElement>(null);
  const phoImgRef = useRef<HTMLImageElement>(null);
  const panelLRef = useRef<HTMLElement>(null);
  const panelRRef = useRef<HTMLElement>(null);
  const hintRef = useRef<HTMLSpanElement>(null);
  const barRef = useRef<HTMLElement>(null);
  const pctRef = useRef<HTMLSpanElement>(null);
  const stepsRef = useRef<HTMLOListElement>(null);
  const filtersRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLElement | null)[]>([]);
  const pcRef = useRef<HTMLCanvasElement>(null);
  const mailRef = useRef<HTMLDivElement>(null);
  const mcamRef = useRef<HTMLDivElement>(null);

  // Bridge between React state (the filter) and the scroll code below
  const filterRef = useRef<FilterKey>("all");
  const apiRef = useRef<{ refilter: () => void } | null>(null);

 // Build the smoke texture once
useEffect(() => {
  if (smokeRef.current) smokeRef.current.style.backgroundImage = `url(${makeSmoke()})`;
}, []);

  useEffect(() => {
    const story = storyRef.current;
    const stage = stageRef.current;
    const wipe = wipeRef.current;
    const fx = fxRef.current;
    const world = worldRef.current;
    const ring = ringRef.current;
    const tab = tabRef.current;
    const pho = phoRef.current;
    const tabScreen = tabScreenRef.current;
    const phoScreen = phoScreenRef.current;
    const tabImg = tabImgRef.current;
    const phoImg = phoImgRef.current;
    const panelL = panelLRef.current;
    const panelR = panelRRef.current;
    const hint = hintRef.current;
    const bar = barRef.current;
    const pct = pctRef.current;
    const stepsEl = stepsRef.current;
    const filters = filtersRef.current;
    const pc = pcRef.current;
    const mail = mailRef.current;
    const mcam = mcamRef.current;
    if (!pc || !mail || !mcam || !story || !stage || !wipe || !fx || !world || !ring || !tab || !pho || !tabScreen || !phoScreen || !tabImg || !phoImg || !panelL || !panelR || !hint || !bar || !pct || !stepsEl || !filters) return;

    const cards = cardRefs.current;
    const root = document.documentElement;
    const spin = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 1;

    let ticking = false;
    let lastStep = -1;
    let lastLight = false;
    let lastCover = false;
    let lastReady = true; // forces the first frame to apply the "not ready" state
    let lastRingOn = true; // forces the first frame to apply the ring state
    let lastPct = -1;
    let lastFilter: FilterKey = "all";
    let morphTimer: ReturnType<typeof setTimeout> | undefined;
    let L = 0;       // how far the project list overflows the screen (px): this is how much it scrolls
    let camMax = 0;  // how far the camera pans down to reach the email form (px)
    let camS = 0;    // current camera position (px)
    let topPad = 90; // space taken by the category chips at the top (px)

    // Layout of the final grid (recalculated on resize and when the filter changes)
    let cols = 5;
    let cw = 200;
    let ch = 112;
    let R = 400;
    let grid: { x: number; y: number; v: boolean }[] = projects.map(() => ({ x: 0, y: 0, v: false }));

    const place = () => {
      const vh = stage.clientHeight;
      const f = filterRef.current;
      const vis: number[] = [];
      projects.forEach((p, i) => {
        if (f === "all" || p.category === f) vis.push(i);
      });
      const m = vis.length;
      const rows = Math.max(1, Math.ceil(m / cols));
      const listH = rows * ch + (rows - 1) * GAP;
      const avail = vh - topPad - BOTTOM_PAD;
      const fits = listH <= avail;
      // Short list: centred on the screen. Long list: starts under the chips and scrolls with the page.
      const top = fits ? topPad + (avail - listH) / 2 : topPad;
      L = fits ? 0 : Math.ceil(listH - avail);
      const oy = vh * 0.52; // the 3D world's origin, in stage coordinates
      grid = projects.map(() => ({ x: 0, y: 0, v: false }));
      vis.forEach((i, k) => {
        const r = Math.floor(k / cols);
        const c = k % cols;
        const rc = Math.min(cols, m - r * cols);
        grid[i] = { x: (c - (rc - 1) / 2) * (cw + GAP), y: top + ch / 2 + r * (ch + GAP) - oy, v: true };
      });

      // The email form sits below the list; the camera pans down to it while the particles flow
      const mailTop = top + listH + FORM_GAP;
      mcam.style.setProperty("--mt", `${mailTop - oy}px`);
      const mailBottom = mailTop + mail.offsetHeight;
      // The camera stops with the form in the middle of the screen (never pushing its top off the screen)
      const mailMid = (mailTop + mailBottom) / 2;
      camMax = Math.max(L, Math.min(mailMid - vh / 2, mailTop - 16));
      story.style.height = `calc(${BASE_VH + EXTRA_VH * END_AT}vh + ${L}px)`; // the list's own scroll length is added on top
    };

    const layout = () => {
      const vw = window.innerWidth;
      cols = vw < 560 ? 2 : vw < 900 ? 3 : 5;
      cw = Math.min(170, (vw - 32 - (cols - 1) * GAP) / cols);
      ch = Math.max(96, cw * 0.68);
      R = Math.max((cw + 16) / (2 * Math.sin(Math.PI / RING)), 240);
      stage.style.setProperty("--cw", `${cw}px`);
      stage.style.setProperty("--ch", `${ch}px`);
      // The list starts below the category chips
      topPad = filters.getBoundingClientRect().bottom - stage.getBoundingClientRect().top + 6;
      place();
    };

    // ---- Cards -> particles -> email form ----
    interface PF {
      N: number; W: number; H: number; ST: number;
      ax: Float32Array; ay: Float32Array; bx: Float32Array; by: Float32Array;
      cx: Float32Array; cy: Float32Array; dl: Float32Array;
      ca: Uint8Array; cb: Uint8Array;
      img: ImageData; buf: Uint32Array; c2: CanvasRenderingContext2D;
    }
    let pf: PF | null = null;
    const SANS = "ui-sans-serif, system-ui, sans-serif";

    // The folders as they sit in the list. Only the outlines and the text are painted (not big filled areas),
    // so the number of particles stays small.
    const paintSource = (g: CanvasRenderingContext2D) => {
      const mx = stage.clientWidth / 2;
      const my = stage.clientHeight * 0.52;
      g.textBaseline = "middle";
      projects.forEach((pj, i) => {
        const gr = grid[i];
        if (!gr || !gr.v) return;
        const x = mx + gr.x - cw / 2;
        const y = my + gr.y - ch / 2;
        g.strokeStyle = "#f2c27b";
        g.lineWidth = 2.5;
        g.beginPath();
        [[0, 0], [0.9, 0], [0.93, 0.03], [1, 0.06], [1, 0.34], [0.93, 0.4], [0.93, 1], [0, 1]].forEach(([a, b], k) => {
          if (k) g.lineTo(x + a * cw, y + b * ch);
          else g.moveTo(x + a * cw, y + b * ch);
        });
        g.closePath();
        g.stroke();
        g.fillStyle = "#8a612c";
        g.font = "600 10px " + SANS;
        g.fillText(pj.category, x + cw * 0.09, y + ch * 0.17, cw * 0.74);
        g.font = "800 " + Math.round(clamp(cw * 0.095, 13, 18)) + "px " + SANS;
        g.fillText(pj.name, x + cw * 0.09, y + ch * 0.28, cw * 0.74);
        g.font = "800 10px " + SANS;
        g.fillText(String(i + 1).padStart(2, "0"), x + cw * 0.09, y + ch * 0.88);
      });
    };

    const paintTarget = (g: CanvasRenderingContext2D) => {
      const sr = stage.getBoundingClientRect();
      g.textBaseline = "middle";
      g.textAlign = "left";
      const fontOf = (cs: CSSStyleDeclaration) => `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
      mail.querySelectorAll<HTMLElement>("[data-pt]").forEach((el) => {
        const r = el.getBoundingClientRect();
        if (r.width < 2 || r.height < 2) return;
        const x = r.left - sr.left;
        const y = r.top - sr.top + camS; // measured in page coordinates, whatever the camera position
        const w = r.width;
        const h = r.height;
        const cs = getComputedStyle(el);
        const rad = parseFloat(cs.borderTopLeftRadius) || 0;
        const padL = parseFloat(cs.paddingLeft) || 0;
        const kind = el.dataset.pt;
        const label = cs.textTransform === "uppercase" ? (el.textContent || "").toUpperCase() : el.textContent || "";
        if (kind === "win") {
          g.fillStyle = "#fb923c"; // orange block behind the window, with the window area cut out of it
          rr(g, x + 12, y + 12, w, h, rad);
          g.fill();
          g.save();
          g.globalCompositeOperation = "destination-out";
          rr(g, x, y, w, h, rad);
          g.fill();
          g.restore();
          g.strokeStyle = "#a855f7"; // purple outline, offset the other way
          g.lineWidth = 2;
          rr(g, x - 9, y - 9, w, h, rad);
          g.stroke();
        } else if (kind === "bar") {
          g.fillStyle = "#111827";
          rr(g, x, y, w, h, [rad, rad, 0, 0]);
          g.fill();
          ["#fb923c", "#a855f7", "#34d399"].forEach((c, k) => {
            g.fillStyle = c;
            g.beginPath();
            g.arc(x + 22 + k * 16, y + h / 2, 5, 0, 7);
            g.fill();
          });
        } else if (kind === "row") {
          g.strokeStyle = "#d1d5db";
          g.lineWidth = 2;
          g.beginPath();
          g.moveTo(x, y + h - 1);
          g.lineTo(x + w, y + h - 1);
          g.stroke();
        } else if (kind === "who") {
          g.fillStyle = "#fff7ed";
          rr(g, x, y, w, h, 0);
          g.fill();
          g.strokeStyle = "rgba(251,146,60,.6)";
          g.lineWidth = 1.5;
          rr(g, x + 1, y + 1, w - 2, h - 2, 0);
          g.stroke();
          g.font = fontOf(cs);
          g.fillStyle = cs.color;
          g.fillText(label, x + padL, y + h / 2, w - padL * 2);
        } else if (kind === "chip") {
          g.strokeStyle = "#d1d5db";
          g.lineWidth = 1.5;
          rr(g, x + 1, y + 1, w - 2, h - 2, 0);
          g.stroke();
          g.font = fontOf(cs);
          g.fillStyle = cs.color;
          g.fillText(label, x + padL, y + h / 2, w - padL * 2);
        } else if (kind === "btn") {
          g.fillStyle = "#6b21a8"; // purple edge under the orange face
          rr(g, x, y + 6, w, h, rad);
          g.fill();
          g.fillStyle = "#fb923c";
          rr(g, x, y, w, h, rad);
          g.fill();
          g.font = fontOf(cs);
          g.fillStyle = cs.color;
          g.fillText(label, x + padL, y + h / 2, w - padL * 2);
        } else if (kind === "badge") {
          const bw = el.offsetWidth;
          const bh = el.offsetHeight;
          g.save();
          g.translate(x + w / 2, y + h / 2);
          g.rotate((-4 * Math.PI) / 180);
          g.fillStyle = "#fb923c";
          rr(g, -bw / 2, -bh / 2, bw, bh, rad);
          g.fill();
          g.font = fontOf(cs);
          g.fillStyle = cs.color;
          g.fillText(label, -bw / 2 + padL, 0);
          g.restore();
        } else if (kind === "ph") {
          const field = el as HTMLInputElement;
          g.font = fontOf(cs);
          g.fillStyle = "#9ca3af";
          const ty = el.tagName === "TEXTAREA" ? y + (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.fontSize) || 14) : y + h / 2;
          g.fillText(field.placeholder || "", x + padL, ty, w - padL * 2);
        } else {
          g.font = fontOf(cs);
          g.fillStyle = cs.color;
          // measure where the letters actually render, not the whole box
          const range = document.createRange();
          range.selectNodeContents(el);
          const tr = range.getBoundingClientRect();
          g.fillText(label, tr.left - sr.left, y + h / 2, tr.width + 2);
        }
      });
    };

    const buildParticles = () => {
      const W = stage.clientWidth;
      const Hs = stage.clientHeight;
      const sr = stage.getBoundingClientRect();
      const mr = mail.getBoundingClientRect();
      const Hw = Math.ceil(Math.max(Hs, mr.bottom - sr.top + camS + 12)); // height of the whole list + form
      const ST = W < 760 ? PARTICLE_STEP_PHONE : PARTICLE_STEP_DESKTOP;
      pc.width = W;
      pc.height = Hs;
      const c2 = pc.getContext("2d");
      if (!c2) return;
      const sample = (paint: (g: CanvasRenderingContext2D) => void) => {
        const o = document.createElement("canvas");
        o.width = W;
        o.height = Hw;
        const g = o.getContext("2d", { willReadFrequently: true });
        if (!g) return [] as number[];
        paint(g);
        const d = g.getImageData(0, 0, W, Hw).data;
        const out: number[] = [];
        for (let y = 0; y < Hw; y += ST) {
          for (let x = 0; x < W; x += ST) {
            const i = (y * W + x) * 4;
            if (d[i + 3] > 128) out.push(x, y, d[i], d[i + 1], d[i + 2]);
          }
        }
        return out;
      };
      const A = sample(paintSource);
      const B = sample(paintTarget);
      const na = A.length / 5;
      const nb = B.length / 5;
      if (!na || !nb) return;
      let minY = Infinity;
      let maxY = -Infinity;
      for (let i = 0; i < na; i++) {
        const yy = A[i * 5 + 1];
        if (yy < minY) minY = yy;
        if (yy > maxY) maxY = yy;
      }
      const span = Math.max(1, maxY - minY);
      const N = Math.max(na, nb);
      const ax = new Float32Array(N);
      const ay = new Float32Array(N);
      const bx = new Float32Array(N);
      const by = new Float32Array(N);
      const cx = new Float32Array(N);
      const cy = new Float32Array(N);
      const dl = new Float32Array(N);
      const ca = new Uint8Array(N * 3);
      const cb = new Uint8Array(N * 3);
      for (let i = 0; i < N; i++) {
        const a = Math.floor((i * na) / N) * 5;
        const b = Math.floor((i * nb) / N) * 5;
        ax[i] = A[a]; ay[i] = A[a + 1];
        bx[i] = B[b]; by[i] = B[b + 1];
        ca[i * 3] = A[a + 2]; ca[i * 3 + 1] = A[a + 3]; ca[i * 3 + 2] = A[a + 4];
        cb[i * 3] = B[b + 2]; cb[i * 3 + 1] = B[b + 3]; cb[i * 3 + 2] = B[b + 4];
        // Every piece pours down the page and settles into the form (the form is below the list)
        cx[i] = (ax[i] + bx[i]) / 2 + (Math.random() - 0.5) * 200;
        cy[i] = by[i] + 60 + Math.random() * 180;
        // The cards at the bottom of the list crumble first, the ones at the top last
        dl[i] = clamp(1 - (ay[i] - minY) / span, 0, 1) * 0.6 + Math.random() * 0.4;
      }
      const img = c2.createImageData(W, Hs);
      pf = { N, W, H: Hs, ST, ax, ay, bx, by, cx, cy, dl, ca, cb, img, buf: new Uint32Array(img.data.buffer), c2 };
    };

    // Particles live in page coordinates; the camera position decides which part of the page is on screen
    const drawParticles = (q: number, cam: number) => {
      if (!pf) return;
      const { N, W, H, ST, ax, ay, bx, by, cx, cy, dl, ca, cb, img, buf, c2 } = pf;
      const sz = ST - 1;
      const s = clamp((q - 0.2) / 0.56, 0, 1); // the flight takes a long stretch of scrolling (q 0.2 - 0.76)
      buf.fill(0);
      for (let i = 0; i < N; i++) {
        let u = (s - dl[i] * 0.5) / 0.5;
        u = u < 0 ? 0 : u > 1 ? 1 : u;
        const e = u * u * (3 - 2 * u);
        const iu = 1 - e;
        const y = Math.round(iu * iu * ay[i] + 2 * iu * e * cy[i] + e * e * by[i] - cam);
        if (y < -sz || y >= H) continue; // off screen
        const x = Math.round(iu * iu * ax[i] + 2 * iu * e * cx[i] + e * e * bx[i]);
        const k = i * 3;
        const col =
          (255 << 24) |
          (((ca[k + 2] + (cb[k + 2] - ca[k + 2]) * e) | 0) << 16) |
          (((ca[k + 1] + (cb[k + 1] - ca[k + 1]) * e) | 0) << 8) |
          ((ca[k] + (cb[k] - ca[k]) * e) | 0);
        for (let dy = 0; dy < sz; dy++) {
          const yy = y + dy;
          if (yy < 0 || yy >= H) continue;
          for (let dx = 0; dx < sz; dx++) {
            const xx = x + dx;
            if (xx >= 0 && xx < W) buf[yy * W + xx] = col;
          }
        }
      }
      c2.putImageData(img, 0, 0);
    };

    const update = () => {
      ticking = false;
      const vh = window.innerHeight;
      const vw = window.innerWidth;
      const narrow = vw < 760;
      const r = story.getBoundingClientRect();
      const baseRange = (vh * BASE_VH) / 100 - vh;
      const p = clamp(-r.top / baseRange, 0, 1);
      const dd = Math.max(0, -r.top - baseRange); // px scrolled after the ring story
      const P = (vh * EXTRA_VH) / 100;            // px of scroll for the particle part
      const q = clamp((dd - L) / P, 0, 1);        // 0..1 through the particle part
      // Camera: first the project list scrolls 1:1 with your scroll, then the view glides down to the form while the particles flow
      const camE = spin ? easeInOut(seg(q, 0.2, 0.76)) : seg(q, 0.3, 0.5);
      const S = dd <= L ? dd : L + (camMax - L) * camE;
      camS = S;

      /* ---- Phase timings ---- */
      const t1 = easeOut(seg(p, 0, 0.14));          // tablet spins in and slows down
      const sh = easeInOut(seg(p, 0.12, 0.19));     // tablet slides right and shrinks
      const f = easeInOut(seg(p, 0.31, 0.46));      // flip: tablet -> phone (travels left)
      const hold = seg(p, 0.14, 0.31);
      const holdP = seg(p, 0.49, 0.6);              // phone sways while its details show
      const c = easeInOut(seg(p, 0.6, 0.7));        // phone flips again and glides to the centre
      const rt = seg(p, 0.66, 0.9);                 // slow rotation + the ring's single turn
      const tiltIn = easeInOut(seg(p, 0.64, 0.74));
      const sett = easeInOut(seg(p, 0.9, 0.96));    // ring flattens, cards fly into the grid
      const fadeP = easeInOut(seg(p, 0.915, 0.96)); // phone melts into its grid slot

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
      const tiltP = Math.sin(holdP * Math.PI * 2) * 7 * spin; // sways and returns to 0
      const rx = 8 - 2 * f;

      const tabOn = f === 0 ? t1 > 0.01 : A < 90;
      const phoOn = f > 0 && A >= 90;

      tab.style.visibility = tabOn ? "visible" : "hidden";

      if (tabOn) {
        const tScale = (0.45 + 0.55 * t1) * (1 - sh * (narrow ? 0.14 : 0.22));
        tab.style.opacity = String(clamp(t1 * 2.5, 0, 1));
        tab.style.transform = `translate(-50%,-50%) translate3d(${x}px,${y}px,${-700 * (1 - t1) + lift}px) rotateX(${rx - Math.sin(hold * Math.PI) * 5 * spin * (1 - f)}deg) rotateY(${A}deg) scale(${tScale})`;
      }

      /* ---- Phone: left side -> centre (second flip) -> slow rotation -> grid slot ---- */
      const g0 = grid[0] && grid[0].v ? grid[0] : { x: 0, y: 0 };
      const phoVisible = phoOn && fadeP < 0.995;
      pho.style.visibility = phoVisible ? "visible" : "hidden";
      if (phoVisible) {
        const px = x * (1 - c) + g0.x * sett;
        const py = y * (1 - c) + g0.y * sett;
        // 16 + 360 (second flip) + 344 (slow turn) = 720, so it faces front again when it settles
        const pRy = A - 180 + tiltP + 360 * c * spin + 344 * rt * spin;
        const pRx = 6 + Math.sin(holdP * Math.PI) * 4 * spin;
        const pScale = (narrow ? 0.78 : 1) * 0.92 * (1 - 0.55 * sett);
        pho.style.opacity = String(1 - fadeP);
        pho.style.transform = `translate(-50%,-50%) translate3d(${px}px,${py}px,${lift}px) rotateX(${pRx}deg) rotateY(${pRy}deg) scale(${pScale})`;
      }

      /* ---- Ring of projects around the phone ---- */
      const psi = spin ? 360 * rt : 0;
      // The whole 3D space (phone and ring together) rolls so the left side is down and the right side is up; only the ring spins
      world.style.transform = `translateY(${-S}px) rotateZ(${-RING_TILT * tiltIn * (1 - sett)}deg)`;
      mcam.style.transform = `translateY(${-S}px)`;
      ring.style.transform = `rotateY(${psi}deg)`;

      // Free the cards' GPU layers whenever the ring isn't needed
      const morphing = q > (spin ? 0.2 : 0.3);
      const ringOn = p > 0.62 && !morphing;
      if (ringOn !== lastRingOn) {
        ring.style.display = ringOn ? "" : "none";
        lastRingOn = ringOn;
      }

      cards.forEach((el, i) => {
        if (!el) return;
        const g = grid[i];
        let o: number;
        let cx: number;
        let cy: number;
        let cz: number;
        let rot: number;
        let s: number;

        if (i === 0) {
          // The phone's own project: it appears in its grid slot as the phone melts away
          o = seg(p, 0.915, 0.96) * (g.v ? 1 : 0);
          cx = g.x;
          cy = g.y;
          cz = 0;
          rot = 0;
          s = 1;
        } else {
          const j = i - 1;
          const th = (j * 360) / RING;
          const thn = ((th + 180) % 360) - 180; // same angle, normalised so it turns the short way
          const thr = (th * Math.PI) / 180;
          const st = 0.67 + j * (0.19 / RING); // cards appear one by one
          const a = easeOut(seg(p, st, st + 0.05));
          const k = easeInOut(seg(p, 0.9 + j * 0.003, 0.955 + j * 0.003)); // fly into the grid
          const xr = R * a * Math.sin(thr);
          const zr = R * a * Math.cos(thr);
          const scr = (0.5 + 0.5 * a) * 0.65; // size while orbiting
          const wz = Math.cos(thr + (psi * Math.PI) / 180); // 1 = in front of the phone, -1 = behind
          const dim = (0.35 + (0.65 * (wz + 1)) / 2) * (1 - k) + k;
          cx = xr + (g.x - xr) * k;
          cy = g.y * k;
          cz = zr * (1 - k);
          rot = thn * (1 - k);
          s = scr + (1 - scr) * k;
          o = a * dim * (g.v ? 1 : 1 - k);
        }

        const vis = o > 0.02;
        el.style.visibility = vis ? "visible" : "hidden";
        if (vis) {
          el.style.transform = `translate(-50%,-50%) translate3d(${cx}px,${cy}px,${cz}px) rotateY(${rot}deg) scale(${s})`;
          el.style.setProperty("--o", o.toFixed(2));
        }
      });

      /* Cards and chips only react once everything has settled */
      const ready = p > 0.965;
      if (ready !== lastReady) {
        stage.classList.toggle(styles.ready, ready);
        ring.toggleAttribute("inert", !ready);
        lastReady = ready;
      }
      filters.style.opacity = String(seg(p, 0.92, 0.965) * (1 - seg(q, 0.05, 0.13)));
      filters.style.visibility = q > 0.13 ? "hidden" : "";

      /* ---- Cards hold still, then fall as particles and rebuild as the email form ----
         q 0 - 0.2:    the project list stays put (the handover to particles happens at the very end of this hold)
         q 0.2 - 0.76: the particles flow down and build the form and text
         q 0.76 - 1:   the real form fades in and then holds for the last 20% of the scroll */
      const showP = spin && q > 0.17;
      if (spin && !pf && (showP || p > 0.97)) buildParticles();
      if (showP && pf) {
        pc.style.visibility = "visible";
        pc.style.opacity = String(seg(q, 0.17, 0.2) * (1 - seg(q, 0.76, 0.8)));
        drawParticles(q, S);
      } else {
        pc.style.visibility = "hidden";
      }
      ring.style.opacity = spin && q > 0.17 ? String(1 - seg(q, 0.17, 0.2)) : "";
      const mo = spin ? seg(q, 0.76, 0.8) : seg(q, 0.3, 0.5);
      mail.style.opacity = String(mo);
      mail.style.visibility = mo > 0.01 ? "visible" : "hidden";
      mail.style.pointerEvents = mo > 0.9 ? "auto" : "none";

      /* Screenshots scroll top to bottom while their device is on screen (the image stays screen-sized,
         only its object-position moves, so iOS never has to keep a giant texture) */
      tabImg.style.objectPosition = `50% ${(100 * easeInOut(seg(p, 0.06, 0.31))).toFixed(2)}%`;
      phoImg.style.objectPosition = `50% ${(100 * easeInOut(seg(p, 0.46, 0.6))).toFixed(2)}%`;

      /* ---- Smoke swipe from the right, following the device ----
         The wipe is 180% of the stage wide: an 80% smoke band followed by 100% solid white. */
      const w = easeInOut(seg(p, 0.33, 0.49));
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

      const design = designRef.current;
      if (design) {
        const enter = easeOut(seg(p, 0.49, 0.72)); // rises after the white swipe
        const leave = easeInOut(seg(p, 0.88, 0.95)); // sinks back after the ring
        const rise = enter * (1 - leave);
        design.style.visibility = rise > 0.001 ? "visible" : "hidden";
        const word = design.querySelector("b");
        if (word) word.style.transform = `translate3d(0,${(1 - rise) * 100}%,0)`;
      }

      panelL.classList.toggle(styles.on, p > 0.15 && p < 0.33);
      panelR.classList.toggle(styles.on, p > 0.5 && p < 0.6);

      hint.classList.toggle(styles.gone, p >= 0.03);
      bar.style.transform = `scaleX(${p})`;
      const n = Math.round(p * 100);
      if (n !== lastPct) {
        pct.textContent = String(n).padStart(3, "0");
        lastPct = n;
      }

      const si = p < 0.31 ? 0 : p < 0.64 ? 1 : p < 0.9 ? 2 : 3;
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
      pf = null;
      layout();
      onScroll();
    };

    // Called when a category chip is pressed: cards slide to their new slots
    apiRef.current = {
      refilter: () => {
        if (lastFilter === filterRef.current) return;
        lastFilter = filterRef.current;
        pf = null;
        place();
        world.classList.add(styles.morph);
        update();
        clearTimeout(morphTimer);
        morphTimer = setTimeout(() => world.classList.remove(styles.morph), 700);
      },
    };

    layout();
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    return () => {
      clearTimeout(morphTimer);
      apiRef.current = null;
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      delete root.dataset.cover;
    };
  }, []);

  // Keep the scroll code in sync with the selected category (declared after the effect above on purpose)
  useEffect(() => {
    filterRef.current = filter;
    apiRef.current?.refilter();
  }, [filter]);

  // Checks the form, then sends it to your inbox (Web3Forms), or opens the mail app if no key is set yet
  const clearErr = (k: "name" | "email" | "msg") => setErrs((e) => (e[k] ? { ...e, [k]: "" } : e));
  const sendMail = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    if (f.get("website")) {
      setSentVia("api");
      setSent(true); // hidden field: only bots fill it
      return;
    }
    const name = String(f.get("name") || "").trim();
    const email = String(f.get("email") || "").trim();
    const message = String(f.get("message") || "").trim();
    const type = String(f.get("type") || "");
    const next = {
      name: name ? "" : "Please tell me your name.",
      email: !email ? "Please enter your email." : /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) ? "" : "That email doesn\u2019t look right.",
      msg: message.length < 10 ? "Please write a short message (10 characters minimum)." : "",
    };
    setErrs(next);
    const bad = next.name ? "name" : next.email ? "email" : next.msg ? "message" : "";
    if (bad) {
      (form.elements.namedItem(bad) as HTMLElement | null)?.focus();
      return;
    }
    const subjectText = `Project inquiry${type ? ` (${type})` : ""} from ${name}`;

    if (WEB3FORMS_KEY) {
      setSending(true);
      setFail("");
      try {
        // A plain multipart request (no JSON headers) avoids the CORS preflight that some mobile browsers drop
        const fd = new FormData();
        fd.append("access_key", WEB3FORMS_KEY);
        fd.append("subject", subjectText);
        fd.append("from_name", name);
        fd.append("name", name);
        fd.append("email", email);
        fd.append("project_type", type || "Not specified");
        fd.append("message", message);
        const res = await fetch("https://api.web3forms.com/submit", { method: "POST", body: fd });
        let data: { success?: boolean; message?: string } | null = null;
        try {
          data = await res.json();
        } catch {
          data = null; // the reply wasn't JSON (for example a security check page)
        }
        if (data && data.success) {
          setSentVia("api");
          setSent(true);
        } else {
          setFail(
            data && data.message
              ? `Sorry, it couldn\u2019t be sent (${data.message}).`
              : "Sorry, your message couldn\u2019t be sent. Please try again in a moment."
          );
        }
      } catch {
        setFail("Sorry, your message couldn\u2019t be sent. Check your connection and try again.");
      } finally {
        setSending(false);
      }
      return;
    }

    const body = encodeURIComponent(`${message}\n\n${name} (${email})`);
    setSentVia("mail");
    setSent(true);
    window.location.href = `mailto:ronnel.santos08@gmail.com?subject=${encodeURIComponent(subjectText)}&body=${body}`;
  };
  const sendAnother = () => {
    setSent(false);
    setFail("");
    setErrs({ name: "", email: "", msg: "" });
  };

  const visibleCount = filter === "all" ? projects.length : projects.filter((p) => p.category === filter).length;

  return (
    <section id="projects" className="keep-color w-full">
      <h2 className="sr-only">
        Web Development and Design Projects by Ronnel Santos
      </h2>
      <div className={styles.root}>
        <div ref={storyRef} className={styles.story}>
          <div ref={stageRef} className={styles.stage}>
          <div ref={wipeRef} className={styles.wipe}>
              <div ref={smokeRef} className={styles.smoke} />
              <div className={styles.solid} />
            </div>

            <div ref={designRef} className={styles.design} aria-hidden="true">
  <span className={Russo.className}>
    <b>
      <svg className={styles.wide} viewBox="0 0 300 120">
        <text x="150" y="108" textAnchor="middle" fontSize="120" textLength="296" lengthAdjust="spacingAndGlyphs">PANEL</text>
      </svg>
      <svg className={styles.tall} viewBox="0 0 120 300">
        <text transform="translate(108 150) rotate(-90)" textAnchor="middle" fontSize="120" textLength="296" lengthAdjust="spacingAndGlyphs">PANEL</text>
      </svg>
    </b>
  </span>
</div>

            <header className={`${styles.hud} ${styles.mono}`}>
              <span>◢ Portfolio</span>
              <ol ref={stepsRef} className={styles.steps}>
                {STEPS.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ol>
            </header>

            {/* Category chips appear once the cards have settled */}
            <div
              ref={filtersRef}
              className={styles.sfilters}
              role="group"
              aria-label="Filter projects"
              style={{ opacity: 0 }}
            >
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
            <p className="sr-only" aria-live="polite">
              Showing {visibleCount} project{visibleCount === 1 ? "" : "s"}
            </p>

            {/* Particles that carry the cards over into the email form */}
            <canvas ref={pcRef} className={styles.pc} aria-hidden="true" />

            <div ref={fxRef} className={styles.fx}>
              {/* One shared 3D space: the devices and the ring of cards */}
              <div ref={worldRef} className={styles.world}>
                {/* Tablet: Pak and Go (flips into the phone) */}
                <div ref={tabRef} className={`${styles.dev} ${styles.tablet}`} aria-hidden="true">
                <Edges />
                  <div className={styles.face}>
                    <div ref={tabScreenRef} className={styles.screen}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        ref={tabImgRef}
                        className={styles.shot}
                        src={TABLET_IMG}
                        alt=""
                        decoding="sync"
                        draggable={false}
                      />
                      <div className={styles.glare} />
                    </div>
                  </div>
                  <div className={styles.back} />
                </div>

                {/* Phone: The JC Studios (flips again, rotates in the centre of the ring) */}
                <div ref={phoRef} className={`${styles.dev} ${styles.phone}`} aria-hidden="true">
                <Edges />
                  <div className={styles.face}>
                    <div className={styles.notch} />
                    <div ref={phoScreenRef} className={styles.screen}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        ref={phoImgRef}
                        className={styles.shot}
                        src={PHONE_IMG}
                        alt=""
                        decoding="sync"
                        draggable={false}
                      />
                      <div className={styles.glare} />
                    </div>
                  </div>
                  <div className={styles.back} />
                </div>

                <div ref={ringRef} className={styles.ring}>
                  {projects.map((p, i) => (
                    <RingCard
                      key={p.name}
                      project={p}
                      index={i}
                      setRef={(el) => {
                        cardRefs.current[i] = el;
                      }}
                    />
                  ))}
                </div>
              </div>

              <DetailPanel ref={panelLRef} info={TABLET_INFO} side="left" />
              <DetailPanel ref={panelRRef} info={PHONE_INFO} side="right" />
            </div>

            {/* Email section, built by the particles */}
            <div ref={mcamRef} className={styles.mcam}>
            <div ref={mailRef} className={styles.mail}>
              <div className={styles.mailGrid}>
                <div className={styles.cap}>
                  <span className={`${styles.kicker} ${styles.mono}`} data-pt="text"></span>
                  <h2 className={`${styles.ch} font-russo`}>
                    <span className={styles.chl} data-pt="text">Let&apos;s talk about</span>
                    <span className={styles.chl}>
                      <span data-pt="text">your</span>{" "}
                      <mark className={styles.mark} data-pt="badge">project</mark>
                    </span>
                  </h2>
                  <p className="max-w-3xl text-left font-sans text-lg leading-relaxed text-gray-600 sm:text-2xl max-[760px]:hidden">
                  <span className={styles.cl} data-pt="text">Tell me what you&apos;re building and I&apos;ll</span>
                  <span className={styles.cl} data-pt="text">get back to you with ideas,</span>
                  <span className={styles.cl} data-pt="text">a timeline and a quote.</span>
                </p>
                </div>

                <div className={styles.mfw}>
                  <form className={styles.win} data-pt="win" noValidate onSubmit={sendMail}>
                    <div className={styles.wbar} data-pt="bar">
                      <span className={styles.dots} aria-hidden="true"><i /><i /><i /></span>
                      <span data-pt="text">New message</span>
                    </div>

                    {sent ? (
                      <div className={styles.ok} role="status">
                        <svg viewBox="0 0 84 84" aria-hidden="true">
                          <circle className={styles.okc} cx="42" cy="42" r="30" />
                          <path className={styles.okk} d="M29 43l9 9 18-20" />
                        </svg>
                        <h3 className="font-russo">{sentVia === "api" ? "Message sent" : "Almost there"}</h3>
                        <p>
                          {sentVia === "api"
                            ? "Thanks for reaching out. I\u2019ll reply to the email you gave me as soon as I can."
                            : "Your email app should open with the message ready. Just press send."}
                        </p>
                        <button type="button" className={styles.ghost} onClick={sendAnother}>Write another message</button>
                      </div>
                    ) : (
                      <div>
                        <div className={`${styles.row} ${styles.to}`} data-pt="row">
                          <span className={styles.l} data-pt="text">To</span>
                          <span className={styles.who} data-pt="who">Ronnel Santos &lt;ronnel.santos08@gmail.com&gt;</span>
                        </div>
                        <div className={styles.row} data-pt="row">
                          <label className={styles.l} htmlFor="m-name" data-pt="text">Name</label>
                          <input id="m-name" className={styles.inp} data-pt="ph" name="name" type="text" autoComplete="name" placeholder="Your name" aria-invalid={!!errs.name} onChange={() => clearErr("name")} />
                        </div>
                        {errs.name && <small className={styles.err} role="alert">{errs.name}</small>}
                        <div className={styles.row} data-pt="row">
                          <label className={styles.l} htmlFor="m-email" data-pt="text">Your email</label>
                          <input id="m-email" className={styles.inp} data-pt="ph" name="email" type="email" autoComplete="email" placeholder="you@company.com" aria-invalid={!!errs.email} onChange={() => clearErr("email")} />
                        </div>
                        {errs.email && <small className={styles.err} role="alert">{errs.email}</small>}
                        <div className={`${styles.row} ${styles.subj}`} data-pt="row">
                          <span className={styles.l} id="m-sl" data-pt="text">Subject</span>
                          <div className={styles.chips} role="radiogroup" aria-labelledby="m-sl">
                            {(
                              [
                                ["Business Website", "Business Website"],
                                ["Personal Website", "Personal Website"],
                                ["Digital Product", "Digital Product"],
                                ["Freelancing Service", "Freelancing"],
                              ] as const
                            ).map(([v, lbl]) => (
                              <label key={v} className={styles.chip}>
                                <input type="radio" name="type" value={v} />
                                <span data-pt="chip">{lbl}</span>
                              </label>
                            ))}
                          </div>
                        </div>
                        <div className={styles.msgw}>
                          <label htmlFor="m-msg" className="sr-only">Message</label>
                          <textarea id="m-msg" className={styles.ta} data-pt="ph" name="message" maxLength={1000} placeholder="Tell me about your project: what you need and when." aria-invalid={!!errs.msg} onChange={() => clearErr("msg")} />
                        </div>
                        {errs.msg && <small className={styles.err} role="alert">{errs.msg}</small>}
                        <div className={styles.hp} aria-hidden="true">
                          <label>Website <input type="text" name="website" tabIndex={-1} autoComplete="off" /></label>
                        </div>
                        {fail && (
                          <small className={styles.err} role="alert">
                            {fail}{" "}
                            <a className={styles.erra} href="mailto:ronnel.santos08@gmail.com">Email me directly</a>
                          </small>
                        )}
                        <div className={styles.foot}>
                          <button className={styles.push} type="submit" disabled={sending} aria-busy={sending}>
                            <span className={styles.sh} aria-hidden="true" />
                            <span className={styles.ed} aria-hidden="true" />
                            <span className={styles.fr} data-pt="btn">
                              {sending ? "Sending\u2026" : "Send message"}
                              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M22 2L11 13" /><path d="M22 2l-7 20-4-9-9-4 20-7z" /></svg>
                            </span>
                          </button>
                        </div>
                      </div>
                    )}
                  </form>
                </div>
              </div>
            </div>
            </div>

            <span ref={hintRef} className={`${styles.hint} ${styles.mono}`}>Scroll ▾</span>
            <span ref={pctRef} className={`${styles.pct} ${styles.mono}`}>000</span>
            <div className={styles.bar}>
              <i ref={barRef} />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}