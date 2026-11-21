"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";
import {
  AI_CHATS_EVENT,
  appendMessages,
  clearAllChats,
  deleteChat,
  parseStore,
  readRaw,
  selectChat,
  setCartStatus,
  startNewChat,
  type NewMsg,
} from "@/lib/chat/history";
import type { CartResultStatus } from "@/types";

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(AI_CHATS_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(AI_CHATS_EVENT, onChange);
  };
}

export function useAiChats(userId: string | null) {
  const raw = useSyncExternalStore(
    subscribe,
    () => (userId ? readRaw(userId) : null),
    () => null,
  );
  const store = useMemo(() => parseStore(raw), [raw]);
  const activeChat = store.chats.find((c) => c.id === store.activeId) ?? null;

  const append = useCallback(
    (chatId: string | null, msgs: NewMsg[]) =>
      userId ? appendMessages(userId, chatId, msgs) : null,
    [userId],
  );
  const patchCart = useCallback(
    (
      chatId: string,
      messageId: number,
      productId: string,
      status: CartResultStatus,
    ) => {
      if (userId) setCartStatus(userId, chatId, messageId, productId, status);
    },
    [userId],
  );
  const select = useCallback(
    (id: string) => {
      if (userId) selectChat(userId, id);
    },
    [userId],
  );
  const startNew = useCallback(() => {
    if (userId) startNewChat(userId);
  }, [userId]);
  const remove = useCallback(
    (id: string) => {
      if (userId) deleteChat(userId, id);
    },
    [userId],
  );
  const clearAll = useCallback(() => {
    if (userId) clearAllChats(userId);
  }, [userId]);

  return {
    chats: store.chats,
    activeId: activeChat ? activeChat.id : null,
    activeChat,
    append,
    patchCart,
    select,
    startNew,
    remove,
    clearAll,
  };
}
