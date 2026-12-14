"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { ArrowRight, Bot, FilePlus2, Loader2, Sparkles } from "lucide-react";
import ChatMessage from "./ChatMessage";
import type { ChatRole, ChatSource } from "./ChatMessage";

export interface Message { id: string; role: ChatRole; content: string; sources?: ChatSource[] }
export interface ChatSuggestion { title: string; prompt: string }
interface ChatWindowProps { messages: Message[]; isLoading?: boolean; suggestions?: ChatSuggestion[]; onSuggestion?: (prompt: string) => void; hasDocuments?: boolean }
export default function ChatWindow({ messages, isLoading = false, suggestions = [], onSuggestion, hasDocuments = true }: ChatWindowProps) {
  const bottomRef = useRef<HTMLDivElement>(null);
  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages, isLoading]);
  return <div className="flex h-full flex-col overflow-y-auto bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-violet-50/40 via-white to-white">
    {messages.length === 0 && <div className="flex flex-1 flex-col items-center justify-center px-5 py-8 text-center"><div className="relative flex h-16 w-16 items-center justify-center rounded-[22px] bg-gradient-to-br from-violet-600 to-indigo-600 text-white shadow-xl shadow-violet-200"><Bot size={30}/><span className="absolute -right-1 -top-1 flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-emerald-500"><Sparkles size={11}/></span></div><p className="mt-5 text-[10px] font-bold uppercase tracking-[0.18em] text-violet-600">Your document copilot</p><h2 className="mt-2 max-w-lg text-2xl font-bold tracking-tight text-slate-900 sm:text-[28px]">What would you like to discover?</h2><p className="mt-2 max-w-md text-sm leading-6 text-slate-500">Ask questions in your own words. Answers are based on your indexed documents and include source references.</p>{!hasDocuments ? <Link href="/documents" className="mt-6 inline-flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-200 transition hover:bg-violet-700"><FilePlus2 size={17}/>Upload and index a document<ArrowRight size={15}/></Link> : <div className="mt-7 grid w-full max-w-2xl gap-2 sm:grid-cols-3">{suggestions.map((suggestion) => <button type="button" key={suggestion.title} onClick={() => onSuggestion?.(suggestion.prompt)} className="group rounded-2xl border border-slate-200 bg-white p-4 text-left transition hover:-translate-y-0.5 hover:border-violet-200 hover:shadow-md"><span className="block text-xs font-semibold text-slate-800 group-hover:text-violet-700">{suggestion.title}</span><span className="mt-1.5 block text-[11px] leading-5 text-slate-500">{suggestion.prompt}</span></button>)}</div>}</div>}
    {messages.length > 0 && <div className="mx-auto flex w-full max-w-4xl flex-col gap-7 px-4 py-7 sm:px-8">{messages.map((message) => <ChatMessage key={message.id} role={message.role} content={message.content} sources={message.sources}/>)}</div>}
    {isLoading && <div className="mx-auto flex w-full max-w-4xl items-start gap-3 px-4 pb-6 sm:px-8"><div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-indigo-600 text-white"><Bot size={18}/></div><div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm"><Loader2 size={15} className="animate-spin text-violet-600"/><span className="text-xs text-slate-500">Searching your sources and composing an answer…</span></div></div>}
    <div ref={bottomRef}/>
  </div>;
}
