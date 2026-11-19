import Skeleton from "@/components/ui/Skeleton";

/** ShopCard (explore list) */
export function ShopRowSkeleton({ delay = 0 }: { delay?: number }) {
  return (
    <li className="flex items-center gap-3 rounded-2xl border border-border bg-card p-3">
      <Skeleton className="size-20 shrink-0 rounded-xl" delay={delay} />
      <div className="min-w-0 flex-1 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <Skeleton className="h-4 w-2/5" delay={delay} />
          <Skeleton className="h-5 w-12 rounded-full" delay={delay} />
        </div>
        <Skeleton className="h-3.5 w-1/3" delay={delay} />
        <Skeleton className="h-3 w-1/2" delay={delay} />
      </div>
    </li>
  );
}

/** ProductGrid tile */
export function ProductTileSkeleton({ delay = 0 }: { delay?: number }) {
  return (
    <li className="flex flex-col overflow-hidden rounded-2xl border border-border bg-card">
      <Skeleton className="aspect-square w-full rounded-none" delay={delay} />
      <div className="space-y-2 p-3 pb-2">
        <Skeleton className="h-4 w-4/5" delay={delay} />
        <Skeleton className="h-4 w-1/3" delay={delay} />
      </div>
      <div className="px-3 pb-3">
        <Skeleton className="h-10 w-full rounded-xl" delay={delay} />
      </div>
    </li>
  );
}

/** Orders list / generic row with image */
export function OrderRowSkeleton({ delay = 0 }: { delay?: number }) {
  return (
    <li className="flex items-center gap-3 rounded-2xl border border-border bg-card p-3 sm:p-4">
      <Skeleton className="size-14 shrink-0 rounded-xl" delay={delay} />
      <div className="min-w-0 flex-1 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <Skeleton className="h-4 w-1/3" delay={delay} />
          <Skeleton className="h-5 w-16 rounded-full" delay={delay} />
        </div>
        <Skeleton className="h-3 w-1/4" delay={delay} />
        <Skeleton className="h-4 w-1/5" delay={delay} />
      </div>
    </li>
  );
}

/** Messages inbox row */
export function InboxRowSkeleton({ delay = 0 }: { delay?: number }) {
  return (
    <li className="flex items-center gap-3 rounded-2xl border border-border bg-card p-3 sm:p-4">
      <Skeleton className="size-12 shrink-0 rounded-full" delay={delay} />
      <div className="min-w-0 flex-1 space-y-2">
        <Skeleton className="h-4 w-2/5" delay={delay} />
        <Skeleton className="h-3.5 w-4/5" delay={delay} />
      </div>
      <Skeleton className="h-3 w-10" delay={delay} />
    </li>
  );
}

/** Product manager / dashboard card */
export function ProductCardSkeleton({ delay = 0 }: { delay?: number }) {
  return (
    <li className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4">
      <div className="flex gap-3">
        <Skeleton className="size-20 shrink-0 rounded-xl" delay={delay} />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-4 w-4/5" delay={delay} />
          <Skeleton className="h-4 w-1/3" delay={delay} />
          <Skeleton className="h-5 w-16 rounded-full" delay={delay} />
        </div>
      </div>
      <div className="flex items-center justify-between border-t border-border pt-3">
        <Skeleton className="h-6 w-28 rounded-full" delay={delay} />
        <Skeleton className="h-8 w-16" delay={delay} />
      </div>
    </li>
  );
}

/** Cart + Checkout */
export function CartSkeleton() {
  return (
    <div
      className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6"
      aria-busy="true"
    >
      <Skeleton className="mb-6 h-8 w-44" />
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <ul className="space-y-3">
          {[0, 1, 2].map((i) => (
            <li
              key={i}
              className="flex items-center gap-3 rounded-2xl border border-border bg-card p-3"
            >
              <Skeleton
                className="size-16 shrink-0 rounded-xl"
                delay={i * 0.1}
              />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-3/5" delay={i * 0.1} />
                <Skeleton className="h-4 w-1/4" delay={i * 0.1} />
              </div>
              <Skeleton className="h-9 w-24 rounded-xl" delay={i * 0.1} />
            </li>
          ))}
        </ul>
        <div className="space-y-3 rounded-2xl border border-border bg-card p-5">
          <Skeleton className="h-5 w-1/2" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="mt-2 h-6 w-2/3" />
          <Skeleton className="h-11 w-full rounded-xl" />
        </div>
      </div>
    </div>
  );
}

/** Dashboard / admin layout guard-er fallback */
export function PageSkeleton() {
  return (
    <div aria-busy="true" className="space-y-6">
      <Skeleton className="h-8 w-48" />
      <div className="flex flex-col gap-5 rounded-2xl border border-border bg-card p-5 sm:flex-row sm:items-center sm:p-6">
        <Skeleton className="size-24 shrink-0 rounded-xl" />
        <div className="flex-1 space-y-3">
          <div className="flex gap-2">
            <Skeleton className="h-6 w-40" />
            <Skeleton className="h-6 w-16 rounded-full" />
          </div>
          <Skeleton className="h-4 w-2/3" />
        </div>
        <Skeleton className="h-10 w-28 rounded-xl" />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Skeleton className="h-14 rounded-xl" delay={0.1} />
        <Skeleton className="h-14 rounded-xl" delay={0.2} />
      </div>
    </div>
  );
}
