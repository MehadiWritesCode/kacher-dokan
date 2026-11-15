import Image from "next/image";

type Props = {
  variant?: "mark" | "full";
  className?: string;
  priority?: boolean;
};

export default function Logo({
  variant = "full",
  className = "",
  priority = false,
}: Props) {
  if (variant === "mark") {
    return (
      <Image
        src="/images/logo-transparent-1024.png"
        alt="Parar-Dokan"
        width={1024}
        height={1024}
        priority={priority}
        className={`size-9 ${className}`}
      />
    );
  }

  return (
    <Image
      src="/images/logo-horizontal-1024.png"
      alt="Parar-Dokan"
      width={1024}
      height={300}
      priority={priority}
      className={`h-9 w-auto ${className}`}
    />
  );
}
