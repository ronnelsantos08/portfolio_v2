// app/page.jsx
import { Suspense } from "react";
import Hero from "@/components/Hero";
import Skills from "@/components/Skills";
import Services from "@/components/Services";
import Experience from "@/components/Experience";
import Projects from "@/components/Projects";
import CTASection from "@/components/CTAsection";
import Footer from "@/components/Footer";
import {
  HeroSkeleton,
  CardGridSkeleton,
  ListSkeleton,
} from "@/components/skeletons";

export default function Home() {
  return (
    <main className="flex flex-col items-center justify-start min-h-screen bg-gray-50">
      <Suspense fallback={<HeroSkeleton />}>
        <Hero />
      </Suspense>

      <Suspense fallback={<CardGridSkeleton count={6} />}>
        <Skills />
      </Suspense>

      <Suspense fallback={<CardGridSkeleton />}>
        <Services />
      </Suspense>

      <Suspense fallback={<ListSkeleton />}>
        <Experience />
      </Suspense>

      <Suspense fallback={<CardGridSkeleton />}>
        <Projects />
      </Suspense>

      <CTASection />
      <Footer />
    </main>
  );
}