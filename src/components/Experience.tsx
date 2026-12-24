"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./Experience.module.css";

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
  const [step, setStep] = useState(1); // messages the scroll position asks for
  const [arrived, setArrived] = useState(false); // he has walked in
  const [answered, setAnswered] = useState(0); // replies done "typing"

  const [count, setCount] = useState(0); // message on screen, follows step one by one

  // Scroll position -> number of messages (the character ignores scroll)
  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const el = sectionRef.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const p = Math.max(0, Math.min(1, -r.top / Math.max(1, r.height - window.innerHeight)));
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
        if (e.intersectionRatio >= 0.6) seen = true; // start the walk-in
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
      style={{ height: `${100 + experiences.length * 100}vh` }}
    >
      <div ref={stageRef} className={styles.stage}>
        <div className={styles.cone} aria-hidden="true" />
        <div className={styles.pool} aria-hidden="true" />

        <h2 className={`${styles.title} font-russo`}>Experience</h2>

        {/* Chat bubbles above his head: current question and reply only */}
        <div className={styles.chat} aria-hidden="true">
          {count > 0 && (
            <div key={count} className={styles.turn}>
              <p className={styles.ask}>{experiences[count - 1].ask}</p>
              {answered >= count ? (
                <article className={styles.reply}>
                  <h3>{experiences[count - 1].role}</h3>
                  <p className={styles.where}>
                    {experiences[count - 1].company}, {experiences[count - 1].date}
                  </p>
                  <p>{experiences[count - 1].description}</p>
                  <p className={styles.tags}>{experiences[count - 1].tags.join(", ")}</p>
                </article>
              ) : (
                <div className={styles.typing}>
                  <i />
                  <i />
                  <i />
                </div>
              )}
            </div>
          )}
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
