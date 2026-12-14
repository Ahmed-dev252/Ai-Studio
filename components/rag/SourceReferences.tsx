"use client";

import { BookOpen, ChevronDown, FileText } from "lucide-react";
import type { ChatSource } from "./ChatMessage";

export default function SourceReference({ source }: { source: ChatSource }) {
  return <details className="group overflow-hidden rounded-xl border border-slate-200/80 bg-white"><summary className="flex cursor-pointer list-none items-center gap-2.5 px-3 py-2.5 transition-colors hover:bg-slate-50"><div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-violet-50 text-violet-700"><FileText size={15}/></div><div className="min-w-0 flex-1"><h4 className="truncate text-xs font-medium text-slate-700">{source.title}</h4><div className="mt-0.5 flex items-center gap-1 text-[10px] text-slate-400"><BookOpen size={10}/>{source.pageNumber ? `Page ${source.pageNumber}` : "Document source"}</div></div><ChevronDown size={14} className="text-slate-400 transition group-open:rotate-180"/></summary><div className="border-t border-slate-100 px-3 py-2.5"><p className="text-xs leading-5 text-slate-600">{source.excerpt || "This passage informed the response."}</p></div></details>;
}
