import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import ChatThread from "@/components/messages/ChatThread";
import { createClient } from "@/lib/supabase/server";
import { getLocale } from "@/lib/i18n/server";
import { dictionaries } from "@/lib/i18n/dictionaries";
import type { ConversationHeader, DirectMessage } from "@/types";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const metadata: Metadata = { title: "Messages" };

export default async function ThreadPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(`/login?next=/messages/${id}`);

  const { data: headers } = await supabase.rpc("get_conversation", {
    p_id: id,
  });
  const header = (headers?.[0] ?? null) as unknown as ConversationHeader | null;
  if (!header) notFound();

  // Newest 200, then reversed so the thread reads oldest to newest
  const { data: rows } = await supabase
    .from("messages")
    .select("id, conversation_id, sender_id, body, created_at")
    .eq("conversation_id", id)
    .order("created_at", { ascending: false })
    .limit(200);

  const t = dictionaries[await getLocale()];
  const title = header.as_shop
    ? (header.customer_name ?? t.messages.customer)
    : header.shop_name;

  return (
    <ChatThread
      conversationId={id}
      meId={user.id}
      initialMessages={[...(rows ?? [])].reverse() as DirectMessage[]}
      title={title}
      imageUrl={header.as_shop ? null : header.shop_image_url}
      shopHref={header.as_shop ? undefined : `/shop/${header.shop_id}`}
    />
  );
}
