import Anthropic from "@anthropic-ai/sdk";
import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { systemPrompt } from "@/lib/chat/prompt";
import { TOOLS, runTool, type Point } from "@/lib/chat/tools";

export const runtime = "nodejs";
export const maxDuration = 30;

const MODEL = process.env.ANTHROPIC_MODEL ?? "claude-haiku-5-5";
const MAX_TURNS = 10;
const MAX_CHARS = 500;
const MAX_STEPS = 4;

type ChatMessage = { role: "user" | "assistant"; content: string };

function parseBody(body: unknown) {
  if (typeof body !== "object" || body === null) return null;
  const b = body as Record<string, unknown>;
  if (!Array.isArray(b.messages)) return null;

  const messages: ChatMessage[] = [];
  for (const m of b.messages.slice(-MAX_TURNS)) {
    if (typeof m !== "object" || m === null) return null;
    const { role, content } = m as Record<string, unknown>;
    const r =
      role === "user" ? "user" : role === "assistant" ? "assistant" : null;
    if (!r || typeof content !== "string") return null;
    const text = content.trim().slice(0, MAX_CHARS);
    if (text) messages.push({ role: r, content: text });
  }
  while (messages.length > 0 && messages[0].role !== "user") messages.shift();
  if (messages.length === 0 || messages[messages.length - 1].role !== "user") {
    return null;
  }

  let location: Point | null = null;
  const loc = b.location as { lat?: unknown; lng?: unknown } | null | undefined;
  if (
    loc &&
    typeof loc.lat === "number" &&
    typeof loc.lng === "number" &&
    Number.isFinite(loc.lat) &&
    Number.isFinite(loc.lng) &&
    Math.abs(loc.lat) <= 90 &&
    Math.abs(loc.lng) <= 180
  ) {
    location = { lat: loc.lat, lng: loc.lng };
  }

  return {
    messages,
    location,
    locale: b.locale === "en" ? ("en" as const) : ("bn" as const),
  };
}

export async function POST(request: NextRequest) {
  if (!process.env.ANTHROPIC_API_KEY) {
    return NextResponse.json({ error: "unavailable" }, { status: 503 });
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "login_required" }, { status: 401 });
  }

  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid_request" }, { status: 400 });
  }
  const parsed = parseBody(json);
  if (!parsed) {
    return NextResponse.json({ error: "invalid_request" }, { status: 400 });
  }

  const { data: allowed, error: quotaError } =
    await supabase.rpc("consume_chat_quota");
  if (quotaError) {
    return NextResponse.json({ error: "failed" }, { status: 500 });
  }
  if (!allowed) {
    return NextResponse.json({ error: "rate_limited" }, { status: 429 });
  }

  const client = new Anthropic();
  const system = systemPrompt({
    hasLocation: parsed.location !== null,
    locale: parsed.locale,
  });
  const messages: Anthropic.MessageParam[] = parsed.messages.map((m) => ({
    role: m.role,
    content: m.content,
  }));

  try {
    for (let step = 0; step < MAX_STEPS; step++) {
      const response = await client.messages.create({
        model: MODEL,
        max_tokens: 700,
        system,
        tools: TOOLS,
        messages,
      });

      if (response.stop_reason !== "tool_use") {
        const reply = response.content
          .filter((b): b is Anthropic.TextBlock => b.type === "text")
          .map((b) => b.text)
          .join("\n")
          .trim();
        if (!reply) break;
        return NextResponse.json({ reply });
      }

      messages.push({ role: "assistant", content: response.content });

      const results: Anthropic.ToolResultBlockParam[] = await Promise.all(
        response.content
          .filter((b): b is Anthropic.ToolUseBlock => b.type === "tool_use")
          .map(async (block) => ({
            type: "tool_result" as const,
            tool_use_id: block.id,
            content: JSON.stringify(
              await runTool(supabase, block.name, block.input, parsed.location),
            ),
          })),
      );
      messages.push({ role: "user", content: results });
    }
  } catch (err) {
    console.error("[chat]", err);
    return NextResponse.json({ error: "upstream" }, { status: 502 });
  }

  return NextResponse.json({ error: "failed" }, { status: 502 });
}
