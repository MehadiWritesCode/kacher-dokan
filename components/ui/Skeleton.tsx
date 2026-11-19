import type { CSSProperties } from "react";

type Props = {
  className?: string;
  delay?: number;
};

export default function Skeleton({ className = "", delay = 0 }: Props) {
  return (
    <div
      aria-hidden
      className={`shimmer rounded-lg ${className}`}
      style={{ "--shimmer-delay": `${delay}s` } as CSSProperties}
    />
  );
}
