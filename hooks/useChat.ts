"use client";

import { useCallback, useState } from "react";
import type { Message } from "@/components/rag/ChatWindow";

export function useChat(conversationId?: string) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const send = useCallback(async (message: string) => {
    setIsLoading(true); setError("");
    try {
      const response = await fetch("/api/chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ message, ...(conversationId ? { conversationId } : {}) }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message ?? "Unable to process your question.");
      setMessages((items) => [...items, { id: crypto.randomUUID(), role: "user", content: message }, { id: crypto.randomUUID(), role: "assistant", content: data.answer, sources: data.sources }]);
      return data as { answer: string; conversationId: string; sources: Message["sources"] };
    } catch (e) { const messageText = e instanceof Error ? e.message : "Chat request failed."; setError(messageText); throw e; }
    finally { setIsLoading(false); }
  }, [conversationId]);
  return { messages, setMessages, isLoading, error, send };
}
