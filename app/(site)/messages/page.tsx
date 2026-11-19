import type { Metadata } from "next";
import { redirect } from "next/navigation";
import MessagesInbox from "@/components/messages/MessagesInbox";
import { createClient } from "@/lib/supabase/server";
import type { ConversationRow } from "@/types";

export const metadata: Metadata = { title: "Messages" };

export default async function MessagesPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/messages");

  const { data } = await supabase.rpc("list_conversations");

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6">
      <MessagesInbox initial={(data ?? []) as unknown as ConversationRow[]} />
    </div>
  );
}
