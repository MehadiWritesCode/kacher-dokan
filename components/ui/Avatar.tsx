"use client";

import { useState } from "react";

type Props = {
  name: string;
  src?: string | null;
  className?: string;
  textClass?: string;
};

export default function Avatar({
  name,
  src,
  className = "size-8",
  textClass = "text-sm",
}: Props) {
  const [failed, setFailed] = useState(false);
  const initial = name.trim().charAt(0).toUpperCase() || "?";

  if (src && !failed) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt=""
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`${className} shrink-0 rounded-full object-cover`}
      />
    );
  }

  return (
    <span
      aria-hidden
      className={`flex ${className} ${textClass} shrink-0 items-center justify-center rounded-full bg-primary font-bold text-primary-foreground`}
    >
      {initial}
    </span>
  );
}
