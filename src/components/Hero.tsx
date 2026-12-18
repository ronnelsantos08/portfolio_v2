"use client";

import { useRef } from "react";
import Image from "next/image";
import { ArrowRight, Download, Facebook, Linkedin, Mail, MessageCircle } from "lucide-react";
import { useInView } from "react-intersection-observer";
import styles from "./Hero.module.css";

const headline = ["Crafting", "ideas", "into", "Impactful", "Experiences"];

export default function Hero() {
  const { ref, inView } = useInView({ triggerOnce: true, threshold: 0.3 });
  const { ref: introRef, inView: introIn } = useInView({ triggerOnce: true, threshold: 0.15 });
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
    <section id="home" className="flex w-full items-start justify-center overflow-x-clip">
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
              {word === "ideas" ? (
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
          I&apos;m a web developer and designer, crafting clean, user-friendly interfaces and interactive experiences.
          I combine creativity with code to build websites that not only look great but work seamlessly.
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

                <Image
                  src="/ronnel.png"
                  alt="Ronnel, web developer and designer"
                  width={1024}
                  height={1024}
                  priority
                  sizes="(max-width: 1024px) 78vw, 320px"
                  draggable={false}
                  className={styles.cutout}
                />

                <div className={`${styles.tag} keep-color`}>
                  <b>Ronnel</b>
                  <span>Web Developer &amp; Designer</span>
                </div>
              </div>
            </div>

            {/* Status badge, outside the photo so it never covers it */}
            <span className={`${styles.badge} keep-color`}>
              <i className={styles.dot} aria-hidden="true" />
              Available for freelance
            </span>
          </div>

          {/* ---------- Intro + buttons ---------- */}
          <div
            className={`flex flex-1 transform flex-col items-center text-center transition-all delay-150 duration-700 ease-out lg:items-start lg:text-left ${
              introIn ? "translate-y-0 opacity-100" : "translate-y-8 opacity-0"
            }`}
          >
            <h2 className="font-russo mb-4 text-2xl font-bold text-gray-900 sm:text-3xl">Hi, I&apos;m Ronnel</h2>
            <p className="font-sans text-lg text-gray-600 sm:text-2xl">
              Let&apos;s create clean, modern, and impactful websites together. I&apos;ll help turn your ideas into
              interactive and visually appealing digital experiences.
            </p>

            {/* Buttons */}
            <div className="mt-8 flex flex-wrap items-center justify-center gap-x-5 gap-y-4 lg:justify-start">
              <a href="/RSCV.pdf" download className={`${styles.push} keep-color`}>
                <span className={styles.pushShadow} aria-hidden="true" />
                <span className={styles.pushEdge} aria-hidden="true" />
                <span className={styles.pushFront}>
                  <Download size={20} aria-hidden="true" className={styles.ico} />
                  View Resume
                </span>
              </a>

              <a
                href="https://m.me/ronnel.santos08"
                target="_blank"
                rel="noopener noreferrer"
                className={styles.ghost}
              >
                <MessageCircle size={20} aria-hidden="true" />
                Let&apos;s talk
                <ArrowRight size={18} aria-hidden="true" className={styles.arrow} />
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
