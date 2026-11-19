import Skeleton from "@/components/ui/Skeleton";
import { ProductCardSkeleton } from "@/components/ui/Skeletons";

export default function Loading() {
  return (
    <div aria-busy="true" className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-10 w-36 rounded-xl" />
      </div>
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => (
          <ProductCardSkeleton key={i} delay={i * 0.07} />
        ))}
      </ul>
    </div>
  );
}
