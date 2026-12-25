"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./Experience.module.css";
import StreetLamp from "./StreetLamp";

interface ExperienceItem {
  ask: string; // the incoming message that leads into this entry
  role: string;
  company: string;
  date: string;
  description: string;
  tags: string[];
}

// one scroll step per entry, in this order
const experiences: ExperienceItem[] = [
  {
    role: "Bachelor’s Degree in Information Technology",
    company: "Cavite State University",
    ask: "Hi Ronnel, where did you study?",
    date: "2018 – 2023",
    description:
      "Specialized in software development, databases, and system analysis. Graduated with strong technical foundations.",
    tags: ["Software development", "Databases", "System analysis"],
  },
  {
    role: "Technical Analyst",
    company: "Yngen Datacomm Corp.",
    ask: "What was your first role after graduating?",
    date: "Jan 2024 – Jan 2025",
    description:
      "Supporting system integration and troubleshooting by analyzing technical documentation and coordinating with developers and stakeholders.",
    tags: ["System integration", "Troubleshooting", "Documentation"],
  },
  {
    role: "Computer Science Instructor",
    company: "AISAT College",
    ask: "I heard you teach too?",
    date: "Oct 2026 – Dec 2026",
    description:
      "Teaching computer science concepts and programming fundamentals, developing instructional materials, preparing assessments, and guiding students through hands-on coding activities and practical exercises. Evaluating student performance and fostering problem-solving, logical thinking, and technical skills.",
    tags: ["Programming fundamentals", "Assessments", "Mentoring"],
  },
  {
    role: "Freelance Web Developer",
    company: "Upwork",
    ask: "Do you do freelance work?",
    date: "2017 – Present",
    description:
      "Develop responsive, dynamic, and optimized web applications for startups and small businesses. Optimized website performance for mobile devices, resulting in improved loading times. Collaborated with senior developers on various web projects, learning best practices in front-end development.",
    tags: ["Responsive design", "Performance", "Front-end"],
  },
  {
    role: "Freelance IT Consultant",
    company: "Self-Employed",
    ask: "Any consulting experience?",
    date: "2018 – 2019",
    description:
      "Advised small businesses on IT strategies, infrastructure, and cybersecurity best practices. Managed client relationships and project timelines independently. Gained initial exposure to full-stack development and client requirements gathering.",
    tags: ["IT strategy", "Cybersecurity", "Client management"],
  },
];

export default function ExperienceSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const walkRef = useRef(0); // 0 = off screen, 1 = in the spotlight
  const [step, setStep] = useState(1); // messages the scroll position asks for
  const [arrived, setArrived] = useState(false); // he has walked in
  const [answered, setAnswered] = useState(0); // replies done "typing"
  const [count, setCount] = useState(0); // message on screen, follows step one by one

  // Scroll: the first screen walks him in, the rest shows the messages
  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const el = sectionRef.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight;
      walkRef.current = Math.max(0, Math.min(1, -r.top / vh));
      const p = Math.max(0, Math.min(1, (-r.top - vh) / Math.max(1, r.height - 2 * vh)));
      setStep(Math.min(experiences.length, 1 + Math.floor(p * experiences.length)));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  // Move one message at a time, so a fast scroll can't skip any
  useEffect(() => {
    if (!arrived || count === step || answered !== count) return;
    const forward = step > count;
    const wait = count === 0 ? 0 : forward ? 1200 : 250; // ms to read before moving on
    const t = window.setTimeout(() => setCount(count + (forward ? 1 : -1)), wait);
    return () => clearTimeout(t);
  }, [arrived, step, count, answered]);

  // Short "typing…" pause before each new reply
  useEffect(() => {
    if (count <= answered) {
      if (count < answered) setAnswered(count);
      return;
    }
    const t = window.setTimeout(() => setAnswered(count), 700);
    return () => clearTimeout(t);
  }, [count, answered]);

  // 3D scene: loaded when the section is near, drawn only while on screen
  useEffect(() => {
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!stage || !canvas) return;
    let scene: ReturnType<typeof import("./experienceScene").createExperienceScene> | null = null;
    let dead = false;
    let loading = false;
    let onScreen = false;
    let seen = false;

    const sync = () => {
      scene?.setRunning(onScreen);
      if (seen) scene?.start();
    };
    const resize = () => scene?.resize(stage.clientWidth, stage.clientHeight);

    const load = async () => {
      if (loading) return;
      loading = true;
      try {
        const { createExperienceScene } = await import("./experienceScene");
        if (dead) return;
        scene = createExperienceScene(canvas, {
          reduceMotion: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
          onArrive: () => setArrived(true),
          onLeave: () => {
            setArrived(false);
            setCount(0);
            setAnswered(0);
          },
          getWalk: () => walkRef.current,
        });
        resize();
        sync();
      } catch (error) {
        console.error("Experience scene:", error); // e.g. no WebGL
        setArrived(true);
      }
    };

    const near = new IntersectionObserver(([e]) => e.isIntersecting && load(), { rootMargin: "100% 0px" });
    const visible = new IntersectionObserver(
      ([e]) => {
        onScreen = e.isIntersecting;
        if (e.intersectionRatio >= 0.6) seen = true; // he can be scrolled in from here
        sync();
      },
      { threshold: [0, 0.6] }
    );
    near.observe(stage);
    visible.observe(stage);
    window.addEventListener("resize", resize);
    return () => {
      dead = true;
      near.disconnect();
      visible.disconnect();
      window.removeEventListener("resize", resize);
      scene?.dispose();
    };
  }, []);

  return (
    <section
      id="experience"
      ref={sectionRef}
      className={styles.section}
      style={{ height: `${200 + experiences.length * 100}vh` }}
    >
      <div ref={stageRef} className={styles.stage}>
        <StreetLamp />

        <h2 className={`${styles.title} font-russo`}>Experience</h2>

        {/* Chat history: every message stays, older ones are compact */}
        <div className={styles.history} aria-hidden="true">
          {[1, 0].map((side) => (
            <div key={side} className={styles.col}>
              {experiences.slice(0, count).map((item, i) => {
                const n = i + 1;
                if (n % 2 !== side) return null;
                return (
                  <div
                    key={n}
                    style={{ order: n }}
                    className={`${styles.window} ${styles.side} ${n < count ? styles.old : ""}`}
                  >
                    <header>
                      <b>{item.company}</b>
                      <span>{item.date}</span>
                    </header>
                    <p className={styles.winAsk}>{item.ask}</p>
                    {n < count || answered >= count ? (
                      <article className={styles.winReply}>
                        <h3>{item.role}</h3>
                        <p>{item.description}</p>
                        <ul>
                          {item.tags.map((tag) => (
                            <li key={tag}>{tag}</li>
                          ))}
                        </ul>
                      </article>
                    ) : (
                      <div className={styles.winTyping}>
                        <i />
                        <i />
                        <i />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
        {count > 0 && (
          <p className={styles.hint} aria-hidden="true">
            {count < experiences.length ? "Scroll for the next message" : "That’s my story so far"} ({count}/{experiences.length})
          </p>
        )}

        <canvas ref={canvasRef} className={styles.canvas} aria-hidden="true" />

        {/* Same content for screen readers, not tied to scrolling */}
        <ul className={styles.srOnly}>
          {experiences.map((item) => (
            <li key={item.company}>
              {item.role}, {item.company}, {item.date}. {item.description}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
