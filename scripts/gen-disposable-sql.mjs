import { writeFileSync } from "node:fs";

const URL =
  "https://raw.githubusercontent.com/disposable-email-domains/disposable-email-domains/main/disposable_email_blocklist.conf";

const res = await fetch(URL);
if (!res.ok) {
  console.error(`Download failed: ${res.status}`);
  process.exit(1);
}

const domains = [
  ...new Set(
    (await res.text())
      .split(/\r?\n/)
      .map((l) => l.trim().toLowerCase())
      .filter(
        (l) => l.includes(".") && /^[a-z0-9]([a-z0-9.-]*[a-z0-9])?$/.test(l),
      ),
  ),
];

const chunks = [];
for (let i = 0; i < domains.length; i += 500) {
  const values = domains
    .slice(i, i + 500)
    .map((d) => `('${d}')`)
    .join(",\n  ");
  chunks.push(
    `insert into public.blocked_email_domains (domain) values\n  ${values}\non conflict do nothing;`,
  );
}

writeFileSync(
  "supabase/migrations/006_disposable_domains.sql",
  chunks.join("\n\n") + "\n",
  "utf8",
);
console.log(
  `${domains.length} domains -> supabase/migrations/006_disposable_domains.sql`,
);
