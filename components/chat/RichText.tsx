import Link from "next/link";

const TOKEN =
  /\[([^\]]{1,80})\]\((\/shop\/[0-9a-fA-F-]{36})\)|\*\*([^*]{1,80})\*\*/g;

export default function RichText({
  text,
  onLink,
}: {
  text: string;
  onLink?: () => void;
}) {
  const nodes: React.ReactNode[] = [];
  let last = 0;
  let key = 0;

  for (const m of text.matchAll(TOKEN)) {
    const index = m.index ?? 0;
    if (index > last) nodes.push(text.slice(last, index));

    if (m[1] && m[2]) {
      nodes.push(
        <Link
          key={key++}
          href={m[2]}
          onClick={onLink}
          className="font-semibold text-primary underline"
        >
          {m[1]}
        </Link>,
      );
    } else if (m[3]) {
      nodes.push(<strong key={key++}>{m[3]}</strong>);
    }
    last = index + m[0].length;
  }
  if (last < text.length) nodes.push(text.slice(last));

  return <>{nodes}</>;
}
