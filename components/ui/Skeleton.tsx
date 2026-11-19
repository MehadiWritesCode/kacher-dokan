import type { CSSProperties } from "react";

type Props = {
  className?: string;
  delay?: number;
};

export default function Skeleton({ className = "", delay = 0 }: Props) {
  const base = className.includes("rounded") ? "" : "rounded-lg";
  return (
    <div
      aria-hidden
      className={`shimmer ${base} ${className}`}
      style={{ "--shimmer-delay": `${delay}s` } as CSSProperties}
    />
  );
}
