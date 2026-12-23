"use client";

import { useRef } from "react";
import dynamic from "next/dynamic";
import { Download, Facebook, Linkedin, Mail, MessageCircle } from "lucide-react";
import { useInView } from "react-intersection-observer";
import { useSiteReady } from "./loadingStore";
import styles from "./Hero.module.css";

// The 3D head only runs in the browser (it needs WebGL)
const HeadModel = dynamic(() => import("./HeadModel"), { ssr: false });

const headline = ["Let's", "build", "your", "business", "website", "today,", "because", "why", "not?"];

export default function Hero() {
  const ready = useSiteReady(); // true once the preloader has opened
  const { ref, inView: seen } = useInView({ triggerOnce: true, threshold: 0.3 });
  const { ref: introRef, inView: introSeen } = useInView({ triggerOnce: true, threshold: 0.15 });
  const inView = seen && ready;
  const introIn = introSeen && ready;
  const tiltRef = useRef<HTMLDivElement>(null);

  // The photo card tilts toward the mouse, and the cutout shifts slightly the other way (mouse only)
  const tilt = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = tiltRef.current;
    if (e.pointerType !== "mouse" || !el) return;
    const r = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    el.style.transform = `rotateX(${-y * 9}deg) rotateY(${x * 11}deg)`;
    el.style.setProperty("--tx", String(x));
    el.style.setProperty("--ty", String(y));
  };
  const untilt = () => {
    const el = tiltRef.current;
    if (!el) return;
    el.style.transform = "";
    el.style.setProperty("--tx", "0");
    el.style.setProperty("--ty", "0");
  };

  return (
    <section id="home" className="flex w-full items-start justify-center">
      <div className="mx-auto my-10 flex w-full max-w-3xl flex-col items-center justify-center px-4 sm:px-10 md:px-10 lg:px-0">
        {/* Headline (staggered) */}
        <h1
          ref={ref}
          className="font-russo mb-6 flex flex-wrap justify-center gap-2 text-center text-3xl font-extrabold text-gray-900 sm:text-5xl"
        >
          {headline.map((word, index) => (
            <span
              key={index}
              className={`inline-block transform transition-all duration-700 ease-out ${
                inView ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0"
              }`}
              style={{ transitionDelay: `${index * 0.15}s` }}
            >
              {word === "build" ? (
                <span
                  tabIndex={0}
                  className="keep-color relative inline-block -rotate-6 transform rounded-2xl bg-orange-400 px-2 py-1 text-gray-900 transition-transform duration-500 ease-in-out hover:rotate-0 focus:rotate-0 active:rotate-0"
                >
                  {word}
                  {/* Arrow that flies in from top-right and "hits" the badge */}
                  <span
                    aria-hidden="true"
                    className={`arrow-start text-3xl text-black sm:text-4xl ${inView ? "arrow-animate" : ""}`}
                  >
                    ➤
                  </span>
                </span>
              ) : (
                word
              )}
            </span>
          ))}
        </h1>

        {/* Subtext */}
        <p className="max-w-3xl text-center font-sans text-lg leading-relaxed text-gray-600 sm:text-2xl">
        Looking for leads, better website rankings, or the right search intent? Why do all the hard work yourself when I can handle it for you?
        Sit back, relax, and let me take care of the research, SEO, and lead generation while you focus on growing your business.
        </p>

        {/* Profile + intro */}
        <div
          ref={introRef}
          className="flex flex-col items-center gap-10 p-4 md:gap-16 md:p-10 lg:flex-row lg:justify-center"
        >
          {/* ---------- Photo card ---------- */}
          <div
            className={`${styles.visual} transform transition-all duration-700 ease-out ${
              introIn ? "translate-y-0 opacity-100" : "translate-y-8 opacity-0"
            }`}
            onPointerMove={tilt}
            onPointerLeave={untilt}
          >
            <div ref={tiltRef} className={styles.tilt}>
              <div className={styles.card}>
                <span className={styles.block} aria-hidden="true" />
                <span className={styles.outline} aria-hidden="true" />

                <div className={styles.frame}>
                  <span className={styles.dots} aria-hidden="true" />
                </div>

                {/* 3D head: follows the cursor, and still scatters into particles like before.
                    Tune with: neck, show, particles={false}, showNeckLine (see HeadModel.tsx) */}
                <HeadModel
                  src="/models/ronnel.glb"
                  label="Ronnel, web developer and designer"
                  className={`${styles.cutout} ${styles.cutout3d}`}
                />

                <div className={`${styles.tag} keep-color`}>
                  <b>Ronnel Santos</b>
                  <span>Web Developer &amp; Designer</span>
                </div>
              </div>
            </div>
          </div>

          {/* ---------- Intro + buttons ---------- */}
          <div
            className={`flex flex-1 transform flex-col items-center text-center transition-all delay-150 duration-700 ease-out lg:items-start lg:text-left ${
              introIn ? "translate-y-0 opacity-100" : "translate-y-8 opacity-0"
            }`}
          >
            <h2 className="font-russo mb-4 text-2xl font-bold text-gray-900 sm:text-3xl">What I can bring to the table?</h2>
            <p className="font-sans text-lg text-gray-600 sm:text-2xl">
            From building responsive websites to SEO research, lead generation, and keyword analysis, I'm here to help bring your ideas to life and make your online presence stand out.
            </p>

            {/* Buttons */}
            <div className="mt-8 flex flex-wrap items-center justify-center gap-x-5 gap-y-4 lg:justify-start">
              <a href="/RSCV.pdf" download className={`${styles.btn} ${styles.btnSolid} keep-color`}>
                <Download size={20} aria-hidden="true" />
                View Resume
              </a>

              <a href="#contact" className={`${styles.btn} ${styles.btnLine}`}>
                <MessageCircle size={20} aria-hidden="true" />
                Let&apos;s talk
              </a>
            </div>

            {/* Quick links */}
            <div className="mt-6 flex items-center gap-3">
              <span className="text-sm font-semibold text-gray-600">Find me on</span>
              <a
                href="https://facebook.com/ronnel.santos08"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Visit my Facebook profile"
                className={`${styles.social} keep-color`}
              >
                <Facebook size={20} aria-hidden="true" />
              </a>
              <a
                href="https://linkedin.com/in/ronnel-santos-16aba8280"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Visit my LinkedIn profile"
                className={`${styles.social} keep-color`}
              >
                <Linkedin size={20} aria-hidden="true" />
              </a>
              <a
                href="mailto:ronnel.santos08@gmail.com"
                aria-label="Send me an email"
                className={`${styles.social} keep-color`}
              >
                <Mail size={20} aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
