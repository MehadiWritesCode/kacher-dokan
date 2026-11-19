import Skeleton from "@/components/ui/Skeleton";
import { ProductTileSkeleton } from "@/components/ui/Skeletons";

export default function Loading() {
  return (
    <div
      aria-busy="true"
      className="mx-auto w-full max-w-7xl space-y-4 px-4 pb-24 pt-5 sm:px-6"
    >
      <Skeleton className="h-5 w-24" />
      <div className="grid gap-5 lg:grid-cols-[18rem_minmax(0,1fr)] lg:items-start lg:gap-6">
        <aside className="space-y-3 rounded-2xl border border-border bg-card p-4">
          <Skeleton className="aspect-video w-full rounded-xl" />
          <Skeleton className="h-6 w-2/3" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-5/6" />
          <div className="space-y-2 pt-2">
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-4 w-2/5" />
          </div>
          <Skeleton className="h-11 w-full rounded-xl" />
        </aside>

        <section className="min-w-0 space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <Skeleton className="h-11 w-full rounded-xl sm:w-64" />
            <Skeleton className="h-9 w-40 rounded-full sm:ml-auto" />
          </div>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 xl:grid-cols-4">
            {Array.from({ length: 8 }, (_, i) => (
              <ProductTileSkeleton key={i} delay={i * 0.06} />
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
