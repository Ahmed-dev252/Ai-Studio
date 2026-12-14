"use client";

import { Bot, User } from "lucide-react";
import type { ReactNode } from "react";
import SourceReference from "./SourceReferences";

export type ChatRole = "user" | "assistant";
export interface ChatSource { id: string; title: string; documentId: string; pageNumber: number | null; chunkIndex: number | null; score: number; excerpt?: string }
interface ChatMessageProps { role: ChatRole; content: string; sources?: ChatSource[] }

function formatInline(text: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).filter(Boolean).map((part, index) => {
    if (part.startsWith("**") && part.endsWith("**")) return <strong key={index} className="font-semibold text-slate-900">{part.slice(2, -2)}</strong>;
    if (part.startsWith("`") && part.endsWith("`")) return <code key={index} className="rounded bg-slate-100 px-1 py-0.5 font-mono text-[0.9em] text-violet-700">{part.slice(1, -1)}</code>;
    return part;
  });
}

function formatAnswer(content: string) {
  const blocks = content.trim().split(/\n\s*\n/).filter(Boolean);
  return blocks.map((block, index) => {
    const lines = block.split("\n").map((line) => line.trim()).filter(Boolean);
    if (lines.length && lines.every((line) => /^[-*•]\s+/.test(line))) return <ul key={index} className="list-disc space-y-1.5 pl-5 marker:text-violet-500">{lines.map((line, lineIndex) => <li key={lineIndex}>{formatInline(line.replace(/^[-*•]\s+/, ""))}</li>)}</ul>;
    if (lines.length && lines.every((line) => /^\d+[.)]\s+/.test(line))) return <ol key={index} className="list-decimal space-y-1.5 pl-5 marker:font-semibold marker:text-violet-600">{lines.map((line, lineIndex) => <li key={lineIndex}>{formatInline(line.replace(/^\d+[.)]\s+/, ""))}</li>)}</ol>;
    const heading = lines[0]?.match(/^#{1,3}\s+(.+)$/);
    if (heading) return <div key={index}><h3 className="mb-1 font-semibold text-slate-900">{formatInline(heading[1])}</h3>{lines.slice(1).length > 0 && <p>{formatInline(lines.slice(1).join(" "))}</p>}</div>;
    return <p key={index}>{formatInline(lines.join(" "))}</p>;
  });
}

export default function ChatMessage({ role, content, sources = [] }: ChatMessageProps) {
  const isUser = role === "user";
  return <article className={"flex w-full gap-3 " + (isUser ? "flex-row-reverse" : "flex-row")}>
    <div className={"flex h-8 w-8 shrink-0 items-center justify-center rounded-full " + (isUser ? "bg-slate-100 text-slate-600" : "bg-violet-100 text-violet-700")}>{isUser ? <User size={15}/> : <Bot size={16}/>}</div>
    <div className={"flex min-w-0 max-w-[90%] flex-col gap-3 sm:max-w-[84%] " + (isUser ? "items-end" : "items-start")}>
      <div className={"break-words text-[13px] leading-7 " + (isUser ? "rounded-2xl rounded-tr-sm bg-violet-600 px-4 py-3 text-white shadow-sm shadow-violet-100" : "w-full space-y-3 pt-0.5 text-slate-700")}>{isUser ? content : formatAnswer(content)}</div>
      {!isUser && sources.length > 0 && <div className="w-full space-y-2"><p className="px-0.5 text-[10px] font-semibold text-slate-400">Sources</p>{sources.map((source) => <SourceReference key={source.id} source={source}/>)}</div>}
    </div>
  </article>;
}
