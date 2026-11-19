import Skeleton from "@/components/ui/Skeleton";

export default function Loading() {
  return (
    <div
      aria-busy="true"
      className="mx-auto w-full max-w-3xl space-y-5 px-4 py-6 sm:px-6"
    >
      <Skeleton className="h-5 w-28" />
      <div className="flex items-center justify-between gap-3">
        <Skeleton className="h-8 w-44" />
        <Skeleton className="h-7 w-24 rounded-full" />
      </div>

      <section className="rounded-2xl border border-border bg-card p-4 sm:p-6">
        <div className="flex items-start justify-between">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="flex flex-1 flex-col items-center gap-2">
              <Skeleton className="size-9 rounded-full" delay={i * 0.12} />
              <Skeleton className="h-3 w-12" delay={i * 0.12} />
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-3 rounded-2xl border border-border bg-card p-4 sm:p-6">
        <Skeleton className="h-5 w-20" />
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex justify-between gap-3 py-1.5">
            <Skeleton className="h-4 w-1/2" delay={i * 0.1} />
            <Skeleton className="h-4 w-16" delay={i * 0.1} />
          </div>
        ))}
        <div className="flex justify-between border-t border-border pt-3">
          <Skeleton className="h-5 w-16" />
          <Skeleton className="h-5 w-24" />
        </div>
      </section>
    </div>
  );
}
