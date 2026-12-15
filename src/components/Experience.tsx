// components/Experience.tsx
"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";

type Category = "edu" | "work" | "freelance";

interface ExperienceItem {
  category: Category;
  role: string;
  company: string;
  date: string;
  description: string;
  tags: string[];
}

const experiences: ExperienceItem[] = [
  {
    category: "edu",
    role: "Bachelor’s Degree in Information Technology",
    company: "Cavite State University",
    date: "2018 – 2023",
    description:
      "Specialized in software development, databases, and system analysis. Graduated with strong technical foundations.",
    tags: ["Software development", "Databases", "System analysis"],
  },
  {
    category: "work",
    role: "Technical Analyst",
    company: "Yngen Datacomm Corp.",
    date: "Jan 2024 – Jan 2025",
    description:
      "Supporting system integration and troubleshooting by analyzing technical documentation and coordinating with developers and stakeholders.",
    tags: ["System integration", "Troubleshooting", "Documentation"],
  },
  {
    category: "work",
    role: "Computer Science Instructor",
    company: "AISAT College",
    date: "Oct 2026 – Dec 2026",
    description:
      "Teaching computer science concepts and programming fundamentals, developing instructional materials, preparing assessments, and guiding students through hands-on coding activities and practical exercises. Evaluating student performance and fostering problem-solving, logical thinking, and technical skills.",
    tags: ["Programming fundamentals", "Assessments", "Mentoring"],
  },
  {
    category: "freelance",
    role: "Freelance Web Developer",
    company: "Upwork",
    date: "2017 – Present",
    description:
      "Develop responsive, dynamic, and optimized web applications for startups and small businesses. Optimized website performance for mobile devices, resulting in improved loading times. Collaborated with senior developers on various web projects, learning best practices in front-end development.",
    tags: ["Responsive design", "Performance", "Front-end"],
  },
  {
    category: "freelance",
    role: "Freelance IT Consultant",
    company: "Self-Employed",
    date: "2018 – 2019",
    description:
      "Advised small businesses on IT strategies, infrastructure, and cybersecurity best practices. Managed client relationships and project timelines independently. Gained initial exposure to full-stack development and client requirements gathering.",
    tags: ["IT strategy", "Cybersecurity", "Client management"],
  },
];

const filters: { key: "all" | Category; label: string }[] = [
  { key: "all", label: "All" },
  { key: "work", label: "Work" },
  { key: "edu", label: "Education" },
  { key: "freelance", label: "Freelance" },
];

export default function ExperienceSection() {
  const [filter, setFilter] = useState<"all" | Category>("all");
  const [openIds, setOpenIds] = useState<Set<number>>(new Set());
  const [activeIndex, setActiveIndex] = useState(-1);
  const [revealed, setRevealed] = useState<Set<number>>(new Set());

  const timelineRef = useRef<HTMLDivElement>(null);
  const fillRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<(HTMLLIElement | null)[]>([]);

  const visible = experiences
    .map((item, index) => ({ item, index }))
    .filter(({ item }) => filter === "all" || item.category === filter);

  // Timeline progress line + active dot (closest card to screen center)
  useEffect(() => {
    let ticking = false;

    const update = () => {
      ticking = false;
      const tl = timelineRef.current;
      if (!tl) return;
      const vh = window.innerHeight;

      const r = tl.getBoundingClientRect();
      const p = Math.max(0, Math.min(1, (vh * 0.5 - r.top) / r.height));
      if (fillRef.current) fillRef.current.style.height = `${p * 100}%`;

      let best = -1;
      let bestDist = vh * 0.5;
      itemRefs.current.forEach((el, i) => {
        if (!el) return;
        const b = el.getBoundingClientRect();
        const d = Math.abs(b.top + b.height / 2 - vh / 2);
        if (d < bestDist) {
          bestDist = d;
          best = i;
        }
      });
      setActiveIndex(best);
    };

    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [filter]);

  // Slide cards in as they enter the screen
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      setRevealed(new Set(experiences.map((_, i) => i)));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          if (!en.isIntersecting) return;
          const idx = Number((en.target as HTMLElement).dataset.index);
          setRevealed((prev) => new Set(prev).add(idx));
          io.unobserve(en.target);
        });
      },
      { threshold: 0.15 }
    );
    itemRefs.current.forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, [filter]);

  const toggle = (i: number) =>
    setOpenIds((prev) => {
      const next = new Set(prev);
      if (next.has(i)) next.delete(i);
      else next.add(i);
      return next;
    });

  const changeFilter = (key: "all" | Category) => {
    setFilter(key);
    setRevealed(new Set()); // replay the slide-in for the new list
  };

  return (
    <section id="experience" className="py-20 z-10 w-full">
      <div className="max-w-3xl mx-auto px-6 lg:px-12">
        <h2 className="text-2xl sm:text-3xl font-extrabold text-gray-900 mb-2 font-russo">
          Experience
        </h2>
        <p className="text-gray-600 mb-6">
          Filter by type, scroll to fill the timeline, and click a card to expand it.
        </p>

        {/* Filter chips */}
        <div className="flex flex-wrap gap-2 mb-10" role="group" aria-label="Filter experience">
          {filters.map((f) => (
            <button
              key={f.key}
              type="button"
              aria-pressed={filter === f.key}
              onClick={() => changeFilter(f.key)}
              className={`exp-chip rounded-full border-2 border-gray-900 px-4 py-1.5 text-sm font-semibold transition hover:-translate-y-0.5 hover:-rotate-2 ${
                filter === f.key ? "bg-gray-900 text-white" : "text-gray-900"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {/* Timeline */}
        <div ref={timelineRef} className="relative">
          <div className="exp-rail absolute left-2 top-0 bottom-0 w-0.5 rounded bg-gray-200">
            <div
              ref={fillRef}
              className="w-full rounded bg-gradient-to-b from-orange-400 to-purple-500"
              style={{ height: 0 }}
            />
          </div>

          <ol className="grid gap-6">
            {visible.map(({ item, index }) => {
              const open = openIds.has(index);
              const active = activeIndex === index;
              return (
                <li
                  key={index}
                  ref={(el) => {
                    itemRefs.current[index] = el;
                  }}
                  data-index={index}
                  className={`relative pl-11 transition-all duration-700 ease-out ${
                    revealed.has(index) ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"
                  }`}
                >
                  {/* Dot */}
                  <span
                    aria-hidden="true"
                    className={`exp-dot absolute left-0 top-5 h-[18px] w-[18px] rounded-full border-[3px] transition-all duration-300 ${
                      active
                        ? "exp-dot-active border-orange-400 bg-orange-400 scale-110 shadow-[0_0_0_6px_rgba(251,146,60,0.25)]"
                        : "border-gray-300 bg-gray-50"
                    }`}
                  />

                  {/* Card */}
                  <div
                    className={`exp-card rounded-xl border bg-white shadow-md transition-all duration-300 ${
                      active ? "exp-card-active border-orange-400 shadow-lg" : "border-gray-200"
                    }`}
                  >
                    <button
                      type="button"
                      aria-expanded={open}
                      aria-controls={`exp-more-${index}`}
                      onClick={() => toggle(index)}
                      className="flex w-full items-start justify-between gap-4 rounded-xl p-5 pb-2 text-left focus-visible:outline-2 focus-visible:outline-indigo-500"
                    >
                      <span>
                        <span className="block font-mono text-lg font-semibold text-gray-900">
                          {item.role}
                        </span>
                        <span className="mt-1 block text-sm text-gray-600">
                          {item.company} · {item.date}
                        </span>
                      </span>
                      <ChevronDown
                        aria-hidden="true"
                        className={`mt-1 h-5 w-5 shrink-0 text-orange-600 transition-transform duration-300 ${
                          open ? "rotate-180" : ""
                        }`}
                      />
                    </button>

                    <p className={`px-5 pb-4 text-base text-gray-600 ${open ? "" : "line-clamp-2"}`}>
                      {item.description}
                    </p>

                    <div
                      id={`exp-more-${index}`}
                      className={`grid transition-[grid-template-rows] duration-300 ${
                        open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
                      }`}
                    >
                      <div className="overflow-hidden">
                        <div className="flex flex-wrap gap-2 px-5 pb-5">
                          {item.tags.map((tag) => (
                            <span
                              key={tag}
                              className="exp-tag rounded-full border border-orange-300/60 bg-orange-400/15 px-3 py-1 text-xs font-semibold text-orange-700"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}