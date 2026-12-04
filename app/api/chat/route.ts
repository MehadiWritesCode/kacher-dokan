import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { systemPrompt } from "@/lib/chat/prompt";
import {
  MAX_SHOWN,
  TOOLS,
  runTool,
  type Point,
  type ToolContext,
} from "@/lib/chat/tools";
import { first } from "@/lib/utils/relation";

export const runtime = "nodejs";
export const maxDuration = 30;

const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";
const MODEL = process.env.GROQ_MODEL ?? "llama-3.3-70b-versatile";
const MAX_TURNS = 10;
const MAX_CHARS = 500;
const MAX_STEPS = 4;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type ChatMessage = { role: "user" | "assistant"; content: string };

type ToolCall = {
  id: string;
  type: "function";
  function: { name: string; arguments: string };
};

type GroqMessage =
  | { role: "system" | "user"; content: string }
  | { role: "assistant"; content: string | null; tool_calls?: ToolCall[] }
  | { role: "tool"; tool_call_id: string; content: string };

type GroqResponse = {
  choices?: {
    finish_reason: string;
    message: { content: string | null; tool_calls?: ToolCall[] };
  }[];
};

class RateLimitedError extends Error {}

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

  // Only ids are accepted from the client; names and prices are re-read below
  const shown: string[] = [];
  if (Array.isArray(b.shown)) {
    for (const v of b.shown.slice(0, MAX_SHOWN)) {
      if (typeof v === "string" && UUID.test(v) && !shown.includes(v)) {
        shown.push(v);
      }
    }
  }

  return {
    messages,
    location,
    shown,
    locale: b.locale === "en" ? ("en" as const) : ("bn" as const),
  };
}

type Supabase = Awaited<ReturnType<typeof createClient>>;

// Re-reads products from the database, so the client can't inject text
async function loadKnown(supabase: Supabase, ids: string[]): Promise<string> {
  if (ids.length === 0) return "";

  const { data } = await supabase
    .from("products")
    .select("id, name, price, unit, in_stock, shop_id, shops(name)")
    .in("id", ids);
  if (!data || data.length === 0) return "";

  return JSON.stringify(
    data.map((p) => ({
      product_id: p.id,
      product: p.name,
      price_taka: p.price,
      unit: p.unit,
      in_stock: p.in_stock,
      shop_id: p.shop_id,
      shop_name: first(p.shops)?.name ?? null,
    })),
  );
}

async function callGroq(messages: GroqMessage[]): Promise<GroqResponse> {
  const res = await fetch(GROQ_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: 700,
      temperature: 0.1,
      messages,
      tools: TOOLS,
      tool_choice: "auto",
    }),
  });

  if (res.status === 429) throw new RateLimitedError("groq rate limit");
  if (!res.ok) throw new Error(`Groq ${res.status}: ${await res.text()}`);
  return (await res.json()) as GroqResponse;
}

function safeArgs(raw: string): unknown {
  try {
    return JSON.parse(raw || "{}");
  } catch {
    return {};
  }
}

export async function POST(request: NextRequest) {
  if (!process.env.GROQ_API_KEY) {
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

  const known = await loadKnown(supabase, parsed.shown);

  const messages: GroqMessage[] = [
    {
      role: "system",
      content: systemPrompt({
        hasLocation: parsed.location !== null,
        locale: parsed.locale,
        known,
      }),
    },
    ...parsed.messages.map(
      (m): GroqMessage => ({ role: m.role, content: m.content }),
    ),
  ];

  // Validated cart additions and the products this turn showed to the user
  const ctx: ToolContext = { actions: [], shown: new Set() };
  const addedText =
    parsed.locale === "bn" ? "কার্টে যোগ করা হয়েছে।" : "Added to your cart.";
  const done = (reply: string) =>
    NextResponse.json({
      reply,
      actions: ctx.actions,
      shown: [...ctx.shown],
    });

  try {
    for (let step = 0; step < MAX_STEPS; step++) {
      const response = await callGroq(messages);
      const choice = response.choices?.[0];
      if (!choice) break;

      const toolCalls = choice.message.tool_calls ?? [];

      if (toolCalls.length === 0) {
        const reply = (choice.message.content ?? "").trim();
        if (!reply && ctx.actions.length === 0) break;
        return done(reply || addedText);
      }

      messages.push({
        role: "assistant",
        content: choice.message.content,
        tool_calls: toolCalls,
      });

      const results = await Promise.all(
        toolCalls.map(
          async (call): Promise<GroqMessage> => ({
            role: "tool",
            tool_call_id: call.id,
            content: JSON.stringify(
              await runTool(
                supabase,
                call.function.name,
                safeArgs(call.function.arguments),
                parsed.location,
                ctx,
              ),
            ),
          }),
        ),
      );
      messages.push(...results);
    }

    // Steps ran out after items were already validated: still deliver them
    if (ctx.actions.length > 0) return done(addedText);
  } catch (err) {
    if (err instanceof RateLimitedError) {
      return NextResponse.json({ error: "rate_limited" }, { status: 429 });
    }
    console.error("[chat]", err);
    return NextResponse.json({ error: "upstream" }, { status: 502 });
  }

  return NextResponse.json({ error: "failed" }, { status: 502 });
}
