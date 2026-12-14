"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Bot, FileText, LoaderCircle, Plus, Search, Trash2 } from "lucide-react";
import ChatWindow, { type Message } from "@/components/rag/ChatWindow";
import ChatInput from "@/components/rag/ChatInput";

type Conversation = { id: string; title: string; lastMessage: string; messageCount: number };
type DocumentOption = { id: string; name: string; status: string };
type ApiMessage = { id: string; role: "user" | "assistant"; content: string; sources?: Message["sources"] };
const starters = [
  { title: "Give me a summary", prompt: "Summarize the key ideas in my documents." },
  { title: "Find key details", prompt: "What are the most important facts and figures?" },
  { title: "Compare ideas", prompt: "Compare the main ideas across my documents." },
];

export default function ChatPage() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [conversationId, setConversationId] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [documents, setDocuments] = useState<DocumentOption[]>([]);
  const [documentId, setDocumentId] = useState("");
  const [filter, setFilter] = useState("");
  const [loading, setLoading] = useState(false);
  const [initializing, setInitializing] = useState(true);
  const [error, setError] = useState("");
  const refreshList = useCallback(async () => {
    const response = await fetch("/api/conversations", { cache: "no-store" });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message ?? "Unable to load conversations.");
    setConversations(data.conversations ?? []);
  }, []);
  const filteredConversations = useMemo(() => conversations.filter((item) => item.title.toLowerCase().includes(filter.toLowerCase())), [conversations, filter]);
  useEffect(() => {
    const timer = window.setTimeout(() => {
      void Promise.all([
        refreshList(),
        fetch("/api/documents?limit=50", { cache: "no-store" }).then(async (response) => { const data = await response.json(); if (!response.ok) throw new Error(data.message ?? "Could not load documents."); setDocuments(data.documents ?? []); }),
      ]).then(() => {
        const target = new URLSearchParams(window.location.search).get("conversation");
        if (target) void openConversation(target);
      }).catch((e) => setError(e.message)).finally(() => setInitializing(false));
    }, 0);
    return () => window.clearTimeout(timer);
  }, [refreshList]);
  async function openConversation(id: string) {
    setLoading(true); setError("");
    try {
      const response = await fetch("/api/conversations/" + id, { cache: "no-store" });
      const data = await response.json(); if (!response.ok) throw new Error(data.message ?? "Could not open conversation.");
      setConversationId(id);
      setMessages((data.conversation.messages ?? []).map((item: ApiMessage, index: number) => ({ ...item, id: item.id || id + "-" + index })));
    } catch (e) { setError(e instanceof Error ? e.message : "Could not open conversation."); }
    finally { setLoading(false); }
  }
  async function newConversation() {
    setLoading(true); setError("");
    try {
      const response = await fetch("/api/conversations", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({}) });
      const data = await response.json(); if (!response.ok) throw new Error(data.message ?? "Could not create conversation.");
      const item = data.conversation as Conversation;
      setConversationId(item.id); setMessages([]); setDocumentId(""); setConversations((previous) => [item, ...previous]);
      window.history.replaceState(null, "", "/chat");
    } catch (e) { setError(e instanceof Error ? e.message : "Could not create conversation."); }
    finally { setLoading(false); }
  }
  async function archiveConversation(id: string) {
    if (!window.confirm("Archive this conversation?")) return;
    try {
      const response = await fetch("/api/conversations/" + id, { method: "DELETE" });
      const data = await response.json(); if (!response.ok) throw new Error(data.message ?? "Could not archive conversation.");
      setConversations((items) => items.filter((item) => item.id !== id));
      if (id === conversationId) { setConversationId(""); setMessages([]); }
    } catch (e) { setError(e instanceof Error ? e.message : "Could not archive conversation."); }
  }
  async function handleSend(message: string) {
    if (loading) return;
    const temporaryId = crypto.randomUUID();
    setMessages((items) => [...items, { id: temporaryId, role: "user", content: message }]);
    setLoading(true); setError("");
    try {
      const response = await fetch("/api/chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ message, ...(conversationId ? { conversationId } : {}), ...(documentId ? { documentId } : {}) }) });
      const data = await response.json(); if (!response.ok) throw new Error(data.message ?? "Could not answer this question.");
      if (data.conversationId) setConversationId(data.conversationId);
      setMessages((items) => [...items, { id: crypto.randomUUID(), role: "assistant", content: data.answer, sources: data.sources }]);
      await refreshList();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
      setMessages((items) => items.filter((item) => item.id !== temporaryId));
    } finally { setLoading(false); }
  }
  return <main className="flex h-[calc(100dvh-170px)] min-h-[560px] overflow-hidden rounded-[22px] border border-slate-200 bg-white shadow-sm">
    <aside className="hidden w-[285px] shrink-0 flex-col border-r border-slate-100 bg-slate-50/70 lg:flex"><div className="flex items-center justify-between border-b border-slate-100 px-4 py-4"><div><div className="flex items-center gap-2"><span className="rounded-lg bg-violet-100 p-1.5 text-violet-700"><Bot size={15}/></span><h1 className="text-sm font-bold text-slate-800">RAG conversations</h1></div><p className="mt-1.5 pl-9 text-[11px] text-slate-400">Private · grounded in your files</p></div><button aria-label="New conversation" onClick={() => void newConversation()} disabled={loading} className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 hover:border-violet-200 hover:text-violet-700 disabled:opacity-50"><Plus size={16}/></button></div>
      <div className="border-b border-slate-100 p-3"><div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-2"><Search size={14} className="text-slate-400"/><input value={filter} onChange={(event) => setFilter(event.target.value)} placeholder="Find a conversation" className="min-w-0 flex-1 bg-transparent text-xs outline-none placeholder:text-slate-400"/></div></div>
      <div className="flex-1 space-y-1 overflow-y-auto p-2.5">{filteredConversations.map((item) => <div key={item.id} className={"group flex items-center gap-1 rounded-xl p-2 transition " + (item.id === conversationId ? "bg-white shadow-sm ring-1 ring-violet-100" : "hover:bg-white")}><button onClick={() => void openConversation(item.id)} className="min-w-0 flex-1 text-left"><span className={"block truncate text-xs font-semibold " + (item.id === conversationId ? "text-violet-700" : "text-slate-700")}>{item.title}</span><span className="mt-1 block truncate text-[10px] text-slate-400">{item.lastMessage || "New conversation"}</span></button><button aria-label="Archive conversation" onClick={() => void archiveConversation(item.id)} className="rounded-md p-1.5 text-slate-300 opacity-0 transition hover:bg-red-50 hover:text-red-600 group-hover:opacity-100"><Trash2 size={13}/></button></div>)}{initializing && <LoaderCircle className="mx-auto mt-8 animate-spin text-violet-500" size={18}/>} {!initializing && filteredConversations.length === 0 && <p className="px-3 py-8 text-center text-xs leading-5 text-slate-400">{filter ? "No conversations match." : "Your saved conversations will appear here."}</p>}</div>
      <div className="border-t border-slate-100 p-3"><Link href="/documents" className="flex items-center gap-2 rounded-xl bg-white p-3 text-xs font-medium text-slate-600 ring-1 ring-slate-200/80 transition hover:ring-violet-200"><FileText size={15} className="text-violet-600"/><span className="flex-1">Manage knowledge base</span><span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px]">{documents.filter((doc) => doc.status === "ready").length} ready</span></Link></div>
    </aside>
    <section className="flex min-w-0 flex-1 flex-col"><div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-3.5 sm:px-6"><div className="flex items-center gap-3"><div className="hidden h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-indigo-600 text-white sm:flex"><Bot size={20}/></div><div><div className="flex items-center gap-2"><h2 className="text-sm font-bold text-slate-900 sm:text-base">Document intelligence</h2><span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-emerald-700">RAG active</span></div><p className="mt-1 text-[11px] text-slate-400">Answers grounded in your indexed documents</p></div></div><div className="flex items-center gap-2"><select aria-label="Open saved conversation" value={conversationId} onChange={(event) => event.target.value && void openConversation(event.target.value)} className="max-w-[145px] rounded-lg border border-slate-200 bg-white px-2 py-2 text-xs text-slate-700 outline-none focus:border-violet-300 lg:hidden"><option value="">Recent chats</option>{conversations.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}</select><label htmlFor="chat-document" className="hidden text-[11px] font-medium text-slate-500 sm:inline">Search scope</label><select id="chat-document" value={documentId} onChange={(event) => setDocumentId(event.target.value)} className="max-w-[190px] rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-700 outline-none focus:border-violet-300"><option value="">All indexed documents</option>{documents.filter((doc) => doc.status === "ready").map((doc) => <option key={doc.id} value={doc.id}>{doc.name}</option>)}</select><button onClick={() => void newConversation()} className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:bg-slate-50 lg:hidden" aria-label="New conversation"><Plus size={16}/></button></div></div>
      {error && <p role="alert" className="mx-4 mt-3 rounded-xl border border-red-100 bg-red-50 px-4 py-2.5 text-xs text-red-700 sm:mx-6">{error}</p>}
      <div className="min-h-0 flex-1"><ChatWindow messages={messages} isLoading={loading} onSuggestion={handleSend} suggestions={starters} hasDocuments={documents.some((doc) => doc.status === "ready")}/></div>
      <div className="border-t border-slate-100 bg-white pt-3"><ChatInput onSend={handleSend} isLoading={loading} disabled={documents.every((doc) => doc.status !== "ready")}/></div>
    </section>
  </main>;
}
