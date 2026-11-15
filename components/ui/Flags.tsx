const wrap =
  "inline-flex size-6 shrink-0 overflow-hidden rounded-full ring-1 ring-black/10";

export function BdFlag() {
  return (
    <span className={wrap} aria-hidden>
      <svg
        viewBox="0 0 30 18"
        preserveAspectRatio="xMidYMid slice"
        className="size-full"
      >
        <rect width="30" height="18" fill="#006a4e" />
        <circle cx="15" cy="9" r="4.8" fill="#f42a41" />
      </svg>
    </span>
  );
}

export function GbFlag() {
  return (
    <span className={wrap} aria-hidden>
      <svg
        viewBox="0 0 60 30"
        preserveAspectRatio="xMidYMid slice"
        className="size-full"
      >
        <rect width="60" height="30" fill="#012169" />
        <path d="M0,0 L60,30 M60,0 L0,30" stroke="#fff" strokeWidth="6" />
        <path d="M0,0 L60,30 M60,0 L0,30" stroke="#C8102E" strokeWidth="2" />
        <path d="M30,0 V30 M0,15 H60" stroke="#fff" strokeWidth="10" />
        <path d="M30,0 V30 M0,15 H60" stroke="#C8102E" strokeWidth="6" />
      </svg>
    </span>
  );
}
