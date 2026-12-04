import type { CartResult, CartResultStatus } from "@/types";

export type ChatMsg = {
  id: number;
  role: "user" | "assistant";
  content: string;
  cart?: CartResult[];
  shown?: string[];
};
export type NewMsg = {
  role: "user" | "assistant";
  content: string;
  cart?: CartResult[];
  shown?: string[];
};
export type Chat = {
  id: string;
  title: string;
  updatedAt: number;
  messages: ChatMsg[];
};
export type ChatStore = { chats: Chat[]; activeId: string | null };

export const AI_CHATS_EVENT = "parar-dokan:ai-chats-change";

const MAX_CHATS = 30;
const MAX_MSGS = 40;
const EMPTY: ChatStore = { chats: [], activeId: null };
const STATUSES: CartResultStatus[] = [
  "added",
  "undone",
  "conflict",
  "kept",
  "limit",
];

const storageKey = (userId: string) => `parar-dokan:ai-chats:${userId}`;
const memory = new Map<string, string>();

export function readRaw(userId: string): string | null {
  try {
    const value = localStorage.getItem(storageKey(userId));
    if (value !== null) return value;
  } catch {
    // Storage unavailable, fall back to memory
  }
  return memory.get(userId) ?? null;
}

function cleanCart(value: unknown): CartResult[] | undefined {
  if (!Array.isArray(value)) return undefined;

  const out: CartResult[] = [];
  for (const v of value.slice(0, 5)) {
    if (typeof v !== "object" || v === null) continue;
    const r = v as Record<string, unknown>;
    if (
      typeof r.productId !== "string" ||
      typeof r.shopId !== "string" ||
      typeof r.shopName !== "string" ||
      typeof r.name !== "string" ||
      typeof r.price !== "number" ||
      typeof r.unit !== "string" ||
      typeof r.qty !== "number" ||
      !STATUSES.includes(r.status as CartResultStatus)
    ) {
      continue;
    }
    out.push({
      productId: r.productId,
      shopId: r.shopId,
      shopName: r.shopName,
      name: r.name,
      price: r.price,
      unit: r.unit,
      imageUrl: typeof r.imageUrl === "string" ? r.imageUrl : null,
      qty: r.qty,
      status: r.status as CartResultStatus,
    });
  }
  return out.length > 0 ? out : undefined;
}

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function cleanShown(value: unknown): string[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const ids = value
    .filter((v): v is string => typeof v === "string" && UUID_RE.test(v))
    .slice(0, 15);
  return ids.length > 0 ? ids : undefined;
}

export function parseStore(raw: string | null): ChatStore {
  if (!raw) return EMPTY;
  try {
    const v = JSON.parse(raw) as Partial<ChatStore>;
    if (!Array.isArray(v.chats)) return EMPTY;

    const chats: Chat[] = [];
    for (const c of v.chats) {
      if (
        typeof c?.id !== "string" ||
        typeof c.title !== "string" ||
        typeof c.updatedAt !== "number" ||
        !Array.isArray(c.messages)
      ) {
        continue;
      }
      const messages: ChatMsg[] = c.messages
        .filter(
          (m) =>
            typeof m?.id === "number" &&
            (m.role === "user" || m.role === "assistant") &&
            typeof m.content === "string",
        )
        .map((m) => ({
          id: m.id,
          role: m.role,
          content: m.content,
          cart: cleanCart(m.cart),
          shown: cleanShown(m.shown),
        }))
        .slice(-MAX_MSGS);
      chats.push({
        id: c.id,
        title: c.title,
        updatedAt: c.updatedAt,
        messages,
      });
    }

    const trimmed = chats.slice(0, MAX_CHATS);
    const activeId =
      typeof v.activeId === "string" && trimmed.some((c) => c.id === v.activeId)
        ? v.activeId
        : null;
    return { chats: trimmed, activeId };
  } catch {
    return EMPTY;
  }
}

function load(userId: string): ChatStore {
  return parseStore(readRaw(userId));
}

function save(userId: string, store: ChatStore) {
  const raw = JSON.stringify(store);
  memory.set(userId, raw);
  try {
    localStorage.setItem(storageKey(userId), raw);
  } catch {
    // Memory copy is used instead
  }
  window.dispatchEvent(new Event(AI_CHATS_EVENT));
}

function newId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`;
}

function makeTitle(text: string): string {
  const clean = text.replace(/\s+/g, " ").trim();
  return clean.length > 40 ? `${clean.slice(0, 40)}…` : clean || "Chat";
}

// Returns the chat id, or null when the target chat no longer exists
export function appendMessages(
  userId: string,
  chatId: string | null,
  msgs: NewMsg[],
): string | null {
  const store = load(userId);
  const existing = chatId
    ? store.chats.find((c) => c.id === chatId)
    : undefined;
  if (chatId && !existing) return null;

  const base: Chat = existing ?? {
    id: newId(),
    title: makeTitle(msgs.find((m) => m.role === "user")?.content ?? ""),
    updatedAt: Date.now(),
    messages: [],
  };

  let nextId = base.messages.reduce((max, m) => Math.max(max, m.id), 0) + 1;
  const added: ChatMsg[] = msgs.map((m) => ({
    id: nextId++,
    role: m.role,
    content: m.content.slice(0, 4000),
    cart: m.cart,
    shown: m.shown,
  }));

  const updated: Chat = {
    ...base,
    updatedAt: Date.now(),
    messages: [...base.messages, ...added].slice(-MAX_MSGS),
  };

  save(userId, {
    chats: [updated, ...store.chats.filter((c) => c.id !== updated.id)].slice(
      0,
      MAX_CHATS,
    ),
    activeId: updated.id,
  });
  return updated.id;
}

// Updates one cart card (undo, keep cart, start new cart) without touching order
export function setCartStatus(
  userId: string,
  chatId: string,
  messageId: number,
  productId: string,
  status: CartResultStatus,
) {
  const store = load(userId);
  save(userId, {
    ...store,
    chats: store.chats.map((c) =>
      c.id !== chatId
        ? c
        : {
            ...c,
            messages: c.messages.map((m) =>
              m.id !== messageId || !m.cart
                ? m
                : {
                    ...m,
                    cart: m.cart.map((r) =>
                      r.productId === productId ? { ...r, status } : r,
                    ),
                  },
            ),
          },
    ),
  });
}

export function selectChat(userId: string, id: string) {
  const store = load(userId);
  if (store.chats.some((c) => c.id === id))
    save(userId, { ...store, activeId: id });
}

export function startNewChat(userId: string) {
  save(userId, { ...load(userId), activeId: null });
}

export function deleteChat(userId: string, id: string) {
  const store = load(userId);
  save(userId, {
    chats: store.chats.filter((c) => c.id !== id),
    activeId: store.activeId === id ? null : store.activeId,
  });
}

export function clearAllChats(userId: string) {
  save(userId, EMPTY);
}
