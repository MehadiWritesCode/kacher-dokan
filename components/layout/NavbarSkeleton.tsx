import Skeleton from "@/components/ui/Skeleton";

export default function NavbarSkeleton() {
  return (
    <header
      aria-hidden
      className="sticky top-0 z-50 border-b border-border bg-background/85 backdrop-blur"
    >
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-2 px-4 sm:px-6">
        <div className="flex items-center gap-6">
          <Skeleton className="size-10 rounded-full" />
          <div className="hidden items-center gap-2 md:flex">
            <Skeleton className="h-8 w-24 rounded-full" />
            <Skeleton className="h-8 w-20 rounded-full" delay={0.1} />
            <Skeleton className="h-8 w-20 rounded-full" delay={0.2} />
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Skeleton className="size-9 rounded-full" />
          <Skeleton className="size-9 rounded-full" delay={0.1} />
          <Skeleton
            className="hidden h-9 w-20 rounded-full md:block"
            delay={0.2}
          />
        </div>
      </div>
    </header>
  );
}
