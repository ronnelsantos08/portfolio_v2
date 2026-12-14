// components/skeletons.tsx
import { Skeleton } from "./Skeleton";

export function HeroSkeleton() {
  return (
    <section className="w-full max-w-5xl px-6 py-20 space-y-4">
      <Skeleton className="h-12 w-2/3" />
      <Skeleton className="h-6 w-1/2" />
      <Skeleton className="h-10 w-40" />
    </section>
  );
}

export function CardGridSkeleton({ count = 3 }: { count?: number }) {
  return (
    <section className="w-full max-w-5xl px-6 py-12 space-y-6">
      <Skeleton className="h-8 w-48" />
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: count }).map((_, i) => (
          <Skeleton key={i} className="h-40 w-full" />
        ))}
      </div>
    </section>
  );
}

export function ListSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <section className="w-full max-w-5xl px-6 py-12 space-y-4">
      <Skeleton className="h-8 w-48" />
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="space-y-2">
          <Skeleton className="h-5 w-1/3" />
          <Skeleton className="h-4 w-full" />
        </div>
      ))}
    </section>
  );
}