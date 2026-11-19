import Skeleton from "@/components/ui/Skeleton";

export default function Loading() {
  return (
    <div aria-busy="true" className="space-y-5">
      <Skeleton className="h-8 w-52" />
      <div className="flex gap-2">
        <Skeleton className="h-9 w-24 rounded-full" />
        <Skeleton className="h-9 w-24 rounded-full" delay={0.1} />
        <Skeleton className="h-9 w-24 rounded-full" delay={0.2} />
      </div>
      <ul className="grid gap-4 lg:grid-cols-2">
        {[0, 1, 2, 3].map((i) => (
          <li
            key={i}
            className="space-y-3 rounded-2xl border border-border bg-card p-4"
          >
            <div className="flex gap-3">
              <Skeleton
                className="size-16 shrink-0 rounded-xl"
                delay={i * 0.08}
              />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-5 w-1/2" delay={i * 0.08} />
                <Skeleton className="h-3.5 w-3/4" delay={i * 0.08} />
              </div>
            </div>
            <Skeleton className="h-4 w-full" delay={i * 0.08} />
            <div className="grid grid-cols-2 gap-3">
              <Skeleton className="h-10 rounded-xl" delay={i * 0.08} />
              <Skeleton className="h-10 rounded-xl" delay={i * 0.08} />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
