
"use client";

import { useRef } from "react";
import ParticleCutout from "./ParticleCutout";
import { Download, Facebook, Linkedin, Mail, MessageCircle } from "lucide-react";
import { useInView } from "react-intersection-observer";
import styles from "./Hero.module.css";

const headline = [
  "Web Developer",
  "&",
  "Designer",
  "Creating",
  "Digital",
  "Experiences",
];

export default function Hero() {
  const { ref, inView } = useInView({
    triggerOnce: true,
    threshold: 0.3,
  });

  const { ref: introRef, inView: introIn } = useInView({
    triggerOnce: true,
    threshold: 0.15,
  });

  const tiltRef = useRef<HTMLDivElement>(null);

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
    <section
      id="home"
      aria-label="Introduction"
      className="flex w-full items-start justify-center"
    >
      <div className="mx-auto my-10 flex w-full max-w-3xl flex-col items-center justify-center px-4 sm:px-10 md:px-10 lg:px-0">

        {/* SEO-friendly main heading */}
        <h1
          ref={ref}
          className="font-russo mb-6 flex flex-wrap justify-center gap-2 text-center text-3xl font-extrabold text-gray-900 sm:text-5xl"
        >
          {headline.map((word, index) => (
            <span
              key={index}
              className={`inline-block transform transition-all duration-700 ease-out ${
                inView
                  ? "translate-y-0 opacity-100"
                  : "translate-y-6 opacity-0"
              }`}
              style={{ transitionDelay: `${index * 0.15}s` }}
            >
              {word === "Designer" ? (
                <span
                  tabIndex={0}
                  className="keep-color relative inline-block -rotate-6 transform rounded-2xl bg-orange-400 px-2 py-1 text-gray-900 transition-transform duration-500 ease-in-out hover:rotate-0 focus:rotate-0 active:rotate-0"
                >
                  {word}
                  <span
                    aria-hidden="true"
                    className={`arrow-start text-3xl text-black sm:text-4xl ${
                      inView ? "arrow-animate" : ""
                    }`}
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

        {/* Introduction */}
        <p className="max-w-3xl text-center font-sans text-lg leading-relaxed text-gray-600 sm:text-2xl">
          I&apos;m Ronnel Santos, a web developer and designer passionate
          about building modern, responsive, and user-friendly websites.
          I combine creative design with web technologies to create
          engaging digital experiences that look great and work seamlessly.
        </p>

        {/* Profile + intro */}
        <div
          ref={introRef}
          className="flex flex-col items-center gap-10 p-4 md:gap-16 md:p-10 lg:flex-row lg:justify-center"
        >
          {/* Photo card */}
          <div
            className={`${styles.visual} transform transition-all duration-700 ease-out ${
              introIn
                ? "translate-y-0 opacity-100"
                : "translate-y-8 opacity-0"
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

                <ParticleCutout
                  src="/ronnel.png"
                  label="Ronnel Santos, web developer and designer"
                  className={styles.cutout}
                />

                <div className={`${styles.tag} keep-color`}>
                  <b>Ronnel Santos</b>
                  <span>Web Developer &amp; Designer</span>
                </div>
              </div>
            </div>
          </div>

          {/* Intro + buttons */}
          <div
            className={`flex flex-1 transform flex-col items-center text-center transition-all delay-150 duration-700 ease-out lg:items-start lg:text-left ${
              introIn
                ? "translate-y-0 opacity-100"
                : "translate-y-8 opacity-0"
            }`}
          >
            <h2 className="font-russo mb-4 text-2xl font-bold text-gray-900 sm:text-3xl">
              Hi, I&apos;m Ronnel Santos
            </h2>

            <p className="font-sans text-lg text-gray-600 sm:text-2xl">
              I create modern websites, intuitive user interfaces, and
              interactive web experiences. Let&apos;s turn your ideas into
              functional, visually engaging digital solutions.
            </p>

            {/* Buttons */}
            <div className="mt-8 flex flex-wrap items-center justify-center gap-x-5 gap-y-4 lg:justify-start">
              <a
                href="/RSCV.pdf"
                download
                className={`${styles.btn} ${styles.btnSolid} keep-color`}
              >
                <Download size={20} aria-hidden="true" />
                View Resume
              </a>

              <a
                href="#contact"
                className={`${styles.btn} ${styles.btnLine}`}
              >
                <MessageCircle size={20} aria-hidden="true" />
                Let&apos;s talk
              </a>
            </div>

            {/* Social links */}
            <div className="mt-6 flex items-center gap-3">
              <span className="text-sm font-semibold text-gray-600">
                Find me on
              </span>

              <a
                href="https://facebook.com/ronnel.santos08"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Visit Ronnel Santos on Facebook"
                className={`${styles.social} keep-color`}
              >
                <Facebook size={20} aria-hidden="true" />
              </a>

              <a
                href="https://linkedin.com/in/ronnel-santos-16aba8280"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Visit Ronnel Santos on LinkedIn"
                className={`${styles.social} keep-color`}
              >
                <Linkedin size={20} aria-hidden="true" />
              </a>

              <a
                href="mailto:ronnel.santos08@gmail.com"
                aria-label="Email Ronnel Santos"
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
