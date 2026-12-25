// app/page.jsx
import { Suspense } from "react";
import dynamic from "next/dynamic";
import Preloader from "@/components/Preloader";
import Skills from "@/components/Skills";
import Services from "@/components/Services";
import SectionTransition from "@/components/SectionTransition";
import Experience from "@/components/Experience";
import Projects from "@/components/Projects";
import CTASection from "@/components/CTAsection";
import Footer from "@/components/Footer";
import {
  HeroSkeleton,
  CardGridSkeleton,
  ListSkeleton,
} from "@/components/skeletons";

const Hero = dynamic(() => import("@/components/Hero"), {
  loading: () => <HeroSkeleton />,
});

export default function Home() {
  return (
    <>
      {/* Covers the page until fonts, images, sections and the 3D head are ready */}
      <Preloader />

      <main className="relative z-10 flex flex-col items-center justify-start min-h-screen">
        <Hero />

        <Suspense fallback={<CardGridSkeleton count={6} />}>
          <Skills />
        </Suspense>

        <Suspense fallback={<CardGridSkeleton />}>
          <Services />
        </Suspense>

        {/* Lights-out circle between Services and Experience */}
        <SectionTransition />

        <Suspense fallback={<ListSkeleton />}>
          <Experience />
        </Suspense>

        <Suspense fallback={<CardGridSkeleton />}>
          <Projects />
        </Suspense>

        <CTASection />
        <Footer />
      </main>
    </>
  );
}