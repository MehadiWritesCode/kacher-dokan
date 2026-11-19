import Image from "next/image";

type Props = {
  className?: string;
  priority?: boolean;
  variant?: "mark" | "full";
};

export default function Logo({
  className = "size-10",
  priority = false,
}: Props) {
  return (
    <Image
      src="/images/logo.png"
      alt="Kacher-Dokan"
      width={512}
      height={512}
      priority={priority}
      className={className}
    />
  );
}
