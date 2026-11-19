import Skeleton from "@/components/ui/Skeleton";
import { InboxRowSkeleton } from "@/components/ui/Skeletons";

export default function Loading() {
  return (
    <div
      aria-busy="true"
      className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6"
    >
      <div className="space-y-5">
        <Skeleton className="h-8 w-36" />
        <ul className="space-y-2">
          {Array.from({ length: 6 }, (_, i) => (
            <InboxRowSkeleton key={i} delay={i * 0.08} />
          ))}
        </ul>
      </div>
    </div>
  );
}
