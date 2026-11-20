import Skeleton from "@/components/ui/Skeleton";

function FieldSkeleton({ delay = 0 }: { delay?: number }) {
  return (
    <div className="space-y-2">
      <Skeleton className="h-4 w-24" delay={delay} />
      <Skeleton className="h-11 w-full rounded-xl" delay={delay} />
    </div>
  );
}

export default function Loading() {
  return (
    <div
      aria-busy="true"
      className="mx-auto w-full max-w-2xl space-y-5 px-4 py-6 sm:px-6"
    >
      {/* Title + subtitle */}
      <div className="space-y-2">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-4 w-64 max-w-full" delay={0.05} />
      </div>

      {/* Account card (avatar + name + badges) */}
      <section className="flex items-center gap-4 rounded-2xl border border-border bg-card p-4 sm:p-6">
        <Skeleton className="size-16 shrink-0 rounded-full" />
        <div className="min-w-0 flex-1 space-y-2">
          <Skeleton className="h-5 w-40 max-w-full" />
          <Skeleton className="h-4 w-52 max-w-full" delay={0.05} />
          <div className="flex gap-2 pt-1">
            <Skeleton className="h-5 w-16 rounded-full" delay={0.1} />
            <Skeleton className="h-5 w-14 rounded-full" delay={0.15} />
          </div>
        </div>
      </section>

      {/* Personal info form */}
      <section className="space-y-5 rounded-2xl border border-border bg-card p-4 sm:p-6">
        <Skeleton className="h-5 w-36" delay={0.1} />
        <FieldSkeleton delay={0.1} />
        <FieldSkeleton delay={0.15} />
        <Skeleton className="h-11 w-full rounded-xl sm:max-w-xs" delay={0.2} />
      </section>

      {/* Password form */}
      <section className="space-y-5 rounded-2xl border border-border bg-card p-4 sm:p-6">
        <Skeleton className="h-5 w-40" delay={0.2} />
        <FieldSkeleton delay={0.2} />
        <FieldSkeleton delay={0.25} />
        <FieldSkeleton delay={0.3} />
        <Skeleton className="h-11 w-full rounded-xl sm:max-w-xs" delay={0.35} />
      </section>
    </div>
  );
}
