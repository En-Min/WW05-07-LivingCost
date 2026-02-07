"use client";

function Skeleton({ className }: { className?: string }) {
  return (
    <div
      className={`animate-pulse rounded-lg bg-zinc-200 dark:bg-zinc-800 ${className ?? ""}`}
    />
  );
}

export function LoadingSkeleton() {
  return (
    <div className="min-h-dvh bg-gradient-to-b from-zinc-50 via-white to-zinc-50 text-zinc-900 dark:from-zinc-950 dark:via-black dark:to-zinc-950 dark:text-zinc-100">
      <div className="mx-auto max-w-6xl px-6 py-10">
        <header className="mb-8">
          <Skeleton className="h-9 w-64" />
          <Skeleton className="mt-3 h-4 w-96" />
          <div className="mt-3 flex gap-2">
            <Skeleton className="h-6 w-24 rounded-full" />
            <Skeleton className="h-6 w-32 rounded-full" />
            <Skeleton className="h-6 w-28 rounded-full" />
          </div>
        </header>

        <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
          {/* Sidebar skeleton */}
          <aside className="rounded-2xl border border-black/10 bg-white/80 p-4 dark:border-white/15 dark:bg-black/40 lg:sticky lg:top-6 lg:self-start">
            <Skeleton className="h-5 w-16" />

            <div className="mt-4">
              <Skeleton className="h-3 w-12" />
              <Skeleton className="mt-2 h-10 w-full rounded-xl" />
            </div>

            <div className="mt-4">
              <Skeleton className="h-3 w-20" />
              <div className="mt-2 space-y-2">
                {[...Array(6)].map((_, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <Skeleton className="h-4 w-4" />
                    <Skeleton className="h-4 w-36" />
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-4">
              <Skeleton className="h-3 w-24" />
              <div className="mt-2 space-y-2">
                {[...Array(3)].map((_, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <Skeleton className="h-4 w-4" />
                    <Skeleton className="h-4 w-20" />
                  </div>
                ))}
              </div>
            </div>
          </aside>

          {/* Main content skeleton */}
          <section className="space-y-6">
            <div className="rounded-2xl border border-black/10 bg-white p-4 dark:border-white/15 dark:bg-black">
              <Skeleton className="h-5 w-12" />
              <Skeleton className="mt-4 h-[360px] w-full" />
            </div>

            <div className="rounded-2xl border border-black/10 bg-white p-4 dark:border-white/15 dark:bg-black">
              <Skeleton className="h-5 w-16" />
              <div className="mt-4 space-y-3">
                {[...Array(4)].map((_, i) => (
                  <Skeleton key={i} className="h-12 w-full" />
                ))}
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
