// app/not-found.tsx  (use src/app/not-found.tsx if your project has a src folder)
import Link from "next/link";
import { ArrowLeft, MessageCircle } from "lucide-react";

const links = [
  { href: "/#home", label: "Home" },
  { href: "/#experience", label: "Experience" },
  { href: "/#services", label: "Services" },
  { href: "/#projects", label: "Projects" },
];

// Shared button style: square, dark border, tilts and turns indigo on hover
const btn =
  "keep-color inline-flex min-h-[52px] items-center justify-center gap-2.5 whitespace-nowrap border-2 border-gray-900 px-6 text-base font-extrabold text-gray-900 transition-[color,transform,background-color,border-color] duration-300 hover:-rotate-3 hover:scale-105 hover:border-indigo-500 hover:bg-indigo-500 hover:text-white focus-visible:-rotate-3 focus-visible:scale-105 focus-visible:border-indigo-500 focus-visible:bg-indigo-500 focus-visible:text-white focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-4 focus-visible:outline-indigo-500 active:scale-[0.98] motion-reduce:transition-none motion-reduce:hover:transform-none";

export default function NotFound() {
  return (
    <main className="relative flex min-h-[80vh] w-full items-center justify-center overflow-hidden px-6 py-24">
      {/* Soft dot pattern, same as the photo card, fading out toward the bottom */}
      <div
        aria-hidden="true"
        className="keep-color pointer-events-none absolute inset-0"
        style={{
          backgroundImage: "radial-gradient(rgba(234,88,12,0.2) 1.2px, transparent 1.5px)",
          backgroundSize: "18px 18px",
          WebkitMaskImage: "linear-gradient(to bottom, #000, transparent 85%)",
          maskImage: "linear-gradient(to bottom, #000, transparent 85%)",
        }}
      />

      <div className="relative z-10 mx-auto flex max-w-xl flex-col items-center text-center">
        <p className="font-mono text-xs font-semibold uppercase tracking-[0.25em] text-orange-600">
          ◢ Error 404
        </p>

        {/* 4 [0] 4, with the zero as the tilted orange badge */}
        <h1 className="font-russo mt-4 flex items-center justify-center gap-3 text-[6.5rem] leading-none text-gray-900 sm:gap-5 sm:text-[9rem]">
          <span>4</span>
          <span
            tabIndex={0}
            className="keep-color inline-block -rotate-6 bg-orange-400 px-4 text-gray-900 transition-transform duration-500 ease-in-out hover:rotate-0 focus:rotate-0 sm:px-6"
          >
            0
          </span>
          <span>4</span>
        </h1>

        <h2 className="font-russo mt-6 text-2xl text-gray-900 sm:text-3xl">This page wandered off</h2>
        <p className="mt-3 max-w-md text-lg text-gray-600">
          The link may be broken or the page may have moved. Head back home, or jump straight to a section below.
        </p>

        {/* Buttons: same style as the hero buttons */}
        <div className="mt-8 flex flex-wrap items-center justify-center gap-x-5 gap-y-4">
          <Link href="/" className={`${btn} bg-orange-400`}>
            <ArrowLeft size={20} aria-hidden="true" />
            Back to home
          </Link>

          <a
            href="https://m.me/ronnel.santos08"
            target="_blank"
            rel="noopener noreferrer"
            className={`${btn} bg-transparent`}
          >
            <MessageCircle size={20} aria-hidden="true" />
            Message me
          </a>
        </div>

        {/* Quick links */}
        <ul className="mt-10 flex flex-wrap items-center justify-center gap-2" aria-label="Sections">
          {links.map((l) => (
            <li key={l.href}>
              <Link
                href={l.href}
                className="inline-block border-2 border-gray-900 px-4 py-1.5 text-sm font-semibold text-gray-900 transition hover:-translate-y-0.5 hover:-rotate-2 hover:border-purple-500 hover:text-purple-600 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-indigo-500"
              >
                {l.label}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
}