import { forwardRef, type ReactNode } from "react";
import { Anton, Caveat, Russo_One } from "next/font/google";
import s from "./Showcase.module.css";

const anton = Anton({ weight: "400", subsets: ["latin"] });
const russo = Russo_One({ weight: "400", subsets: ["latin"] });
const hand = Caveat({ weight: "700", subsets: ["latin"] });

// move, marquee, lasso, wand, crop, eyedropper, brush, stamp, eraser, gradient, pen, type, shape, hand, zoom
const TOOLS = [
  "M5 3l14 8-6 2-3 6z", "M4 4h4M12 4h4M20 4v4M20 12v4M20 20h-4M12 20H8M4 20v-4M4 12V8", "M12 4c10 0 10 11 0 11S2 4 12 4zM8 15c-2 3 0 5 2 6",
  "M4 20L15 9M17 3v4M15 5h4M20 11v3", "M7 2v15h15M2 7h15v15", "M14 4l6 6M17 7L7 17l-3 3 1-4L15 6",
  "M20 3L10 13M10 13c-5 0-3 6-7 7 4 2 10 1 9-5z", "M9 4h6l-2 7h6v5H5v-5h6zM4 20h16", "M4 16L14 6l6 6-8 8H8zM9 11l6 6",
  "M3 5h18v14H3zM7 5v14M11 5v14", "M12 3l6 11-6 7-6-7zM12 3v10", "M5 6V4h14v2M12 4v16M9 20h6",
  "M4 4h16v16H4z", "M7 12V6M11 11V4M15 11V5M19 8v7c0 8-10 8-15-1", "M10 3a7 7 0 100 14 7 7 0 000-14zM15 15l6 6",
];

const Logo = () => (
  <svg viewBox="0 0 120 120" aria-hidden="true">
    <circle cx="60" cy="60" r="56" fill="#241b4d" />
    <path d="M18 84L48 36L66 64L77 49L102 84Z" fill="#fb923c" />
    <circle cx="82" cy="33" r="9" fill="#ffe9c4" />
  </svg>
);

const Note = ({ at, children }: { at: string; children: ReactNode }) => (
  <div className={`${s.note} ${at} ${hand.className}`}>
    <span>{children}</span>
    <svg viewBox="0 0 100 60" aria-hidden="true">
      <path pathLength={1} d="M8 6C55 0 88 18 84 50" />
      <path pathLength={1} d="M72 40L84 52L93 37" />
    </svg>
  </div>
);

const Window = ({ title, className = "", children }: { title: string; className?: string; children: ReactNode }) => (
  <div className={`${s.window} ${className}`}>
    <div className={s.titlebar}><i /><i /><i /><span>{title}</span></div>
    {children}
  </div>
);

const Head = ({ title, text }: { title: string; text: string }) => (
  <header>
    <h3 className={anton.className}>{title}</h3>
    <p>{text}</p>
  </header>
);

const Showcase = forwardRef<HTMLDivElement, { href?: string }>(function Showcase(_, ref) {
  return (
    <div ref={ref} className={s.root}>
      <article className={s.view}>
        <Head title="DIGITAL PRODUCT" text="Design and development of products that are functional, engaging and scalable." />
        <Window title="northpeak-logo.psd @ 100% (RGB/8)" className={s.editor}>
          <div className={s.menu} aria-hidden="true">
            {["File", "Edit", "Image", "Layer", "Type", "Select", "Filter", "View", "Window", "Help"].map((m) => <span key={m}>{m}</span>)}
          </div>
          <div className={s.options} aria-hidden="true">
            <span>☑ Auto-select: Layer</span><span>☑ Show transform controls</span><span>Opacity: 100%</span><b>Export</b>
          </div>
          <div className={s.app}>
            <div className={s.tools} aria-hidden="true">
              {TOOLS.map((d, i) => <svg key={d} viewBox="0 0 24 24" className={i === 0 ? s.on : ""}><path d={d} /></svg>)}
              <em />
            </div>
            <div className={s.stage}>
              <div className={s.board}>
                <div className={s.logo}><Logo /><strong className={russo.className}>northpeak</strong></div>
                <Note at={s.n1}>a mark you remember</Note>
                <Note at={s.n2}>clean, readable name</Note>
              </div>
              <div className={s.status} aria-hidden="true">100% · 2400 × 1600 px · 300 ppi</div>
            </div>
            <aside aria-hidden="true">
              <h4>Color</h4>
              <div className={s.picker} />
              <div className={s.swatches}><b /><b /><b /><b /><b /></div>
              <h4>Character</h4>
              <div className={s.field}>Russo One</div>
              <div className={s.field}>96 pt · Tracking −20</div>
              <h4>Layers</h4>
              {["northpeak (text)", "Sun", "Mountain", "Circle", "Background"].map((l, i) => (
                <div key={l} className={`${s.layer} ${i === 0 ? s.on : ""}`}>👁 <u style={{ background: ["#fff", "#ffe9c4", "#fb923c", "#241b4d", "#ddd"][i] }} />{l}</div>
              ))}
            </aside>
          </div>
        </Window>
      </article>

      <article className={s.view}>
        <Head title="FREELANCE" text="Landing pages, logo and banner design, and video editing for your business." />
        <div className={s.desk}>
          <figure>
            <Window title="Landing page">
              <div className={s.address}>‹ › ⟳ <span>🔒 sunrisecoffee.com</span></div>
              <div className={s.site}>
                <nav><b>Sunrise Coffee</b><span>Menu</span><span>Visit</span></nav>
                <div className={s.hero}><strong className={russo.className}>Fresh roasted every morning</strong><em>Order online</em></div>
                <div className={s.cols}><span>Beans</span><span>Drinks</span><span>Pastry</span></div>
              </div>
            </Window>
            <figcaption className={russo.className}>Landing pages</figcaption>
          </figure>
          <figure>
            <Window title="summer-banner.png">
              <div className={s.banner}>
                <small>This weekend only</small>
                <strong className={anton.className}>SUMMER<br />SALE</strong>
                <b>50% OFF</b>
              </div>
              <div className={s.status}>1080 × 1080 px · PNG</div>
            </Window>
            <figcaption className={russo.className}>Banner design</figcaption>
          </figure>
          <figure>
            <Window title="promo-edit.mp4" className={s.video}>
              <div className={s.preview}><span>▶</span><small>Your story, in 30 seconds</small></div>
              <div className={s.controls}>⏮ ▶ ⏭ <span>00:00:12:08 / 00:00:30:00</span></div>
              <div className={s.timeline}>
                {[["V2", "Title"], ["V1", "Intro", "Product", "Outro"], ["A1", "Music"]].map(([track, ...clips]) => (
                  <div key={track} className={s.track}><b>{track}</b>{clips.map((c) => <span key={c}>{c}</span>)}</div>
                ))}
              </div>
            </Window>
            <figcaption className={russo.className}>Video editing</figcaption>
          </figure>
        </div>
      </article>
    </div>
  );
});

export default Showcase;
