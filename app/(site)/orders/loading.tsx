import Skeleton from "@/components/ui/Skeleton";
import { OrderRowSkeleton } from "@/components/ui/Skeletons";

export default function Loading() {
  return (
    <div
      aria-busy="true"
      className="mx-auto w-full max-w-3xl space-y-5 px-4 py-6 sm:px-6"
    >
      <Skeleton className="h-8 w-40" />
      <ul className="space-y-3">
        {Array.from({ length: 5 }, (_, i) => (
          <OrderRowSkeleton key={i} delay={i * 0.08} />
        ))}
      </ul>
    </div>
  );
}
