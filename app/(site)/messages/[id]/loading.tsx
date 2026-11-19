import Skeleton from "@/components/ui/Skeleton";

const bubbles = [
  { mine: false, w: "w-48" },
  { mine: false, w: "w-64" },
  { mine: true, w: "w-40" },
  { mine: false, w: "w-56" },
  { mine: true, w: "w-52" },
];

export default function Loading() {
  return (
    <div
      aria-busy="true"
      className="mx-auto flex h-[calc(100dvh-4rem)] w-full max-w-3xl flex-col sm:py-4"
    >
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden border-border bg-background sm:rounded-2xl sm:border">
        <div className="flex items-center gap-3 border-b border-border bg-card px-3 py-3">
          <Skeleton className="size-9 rounded-full" />
          <Skeleton className="size-10 rounded-full" />
          <Skeleton className="h-4 w-32" />
        </div>
        <div className="flex-1 space-y-3 px-4 py-4">
          {bubbles.map((b, i) => (
            <div key={i} className={`flex ${b.mine ? "justify-end" : ""}`}>
              <Skeleton
                className={`h-10 ${b.w} max-w-[75%] rounded-2xl`}
                delay={i * 0.1}
              />
            </div>
          ))}
        </div>
        <div className="flex items-end gap-2 border-t border-border bg-card p-3">
          <Skeleton className="h-11 flex-1 rounded-xl" />
          <Skeleton className="size-11 rounded-xl" />
        </div>
      </div>
    </div>
  );
}
