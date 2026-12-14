"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { ArrowRight, Command, FileText, Image as ImageIcon, LoaderCircle, MessageSquare, Search, Sparkles, X } from "lucide-react";

type SearchResult = { id: string; kind: "document" | "image" | "chat"; title: string; description: string; href: string };
const icons = { document: FileText, image: ImageIcon, chat: MessageSquare };

export default function WorkspaceSearch() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [active, setActive] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    function onKey(event: globalThis.KeyboardEvent) {
      if ((event.key === "/" || (event.key.toLowerCase() === "k" && (event.metaKey || event.ctrlKey))) && !(event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement)) { event.preventDefault(); input.current?.focus(); setOpen(true); }
      if (event.key === "Escape") { setOpen(false); input.current?.blur(); }
    }
    function onPointer(event: MouseEvent) { if (!root.current?.contains(event.target as Node)) setOpen(false); }
    window.addEventListener("keydown", onKey); window.addEventListener("mousedown", onPointer);
    return () => { window.removeEventListener("keydown", onKey); window.removeEventListener("mousedown", onPointer); };
  }, []);
  useEffect(() => {
    const term = query.trim();
    if (term.length < 2) return;
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      setLoading(true);
      void fetch(`/api/search?q=${encodeURIComponent(term)}`, { signal: controller.signal, cache: "no-store" }).then(async (response) => { const data = await response.json(); if (!response.ok) throw new Error(data.message); setResults(data.results ?? []); setActive(0); }).catch((error: unknown) => { if (!(error instanceof DOMException && error.name === "AbortError")) setResults([]); }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    }, 220);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [query]);
  function onKeyDown(event: ReactKeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown" && results.length) { event.preventDefault(); setActive((index) => (index + 1) % results.length); }
    if (event.key === "ArrowUp" && results.length) { event.preventDefault(); setActive((index) => (index - 1 + results.length) % results.length); }
    if (event.key === "Enter" && results[active]) { router.push(results[active].href); setOpen(false); }
  }
  return <div ref={root} className="relative w-full max-w-xl">
    <div className={`flex items-center gap-3 rounded-xl border bg-slate-50 px-3.5 py-2.5 transition focus-within:border-violet-300 focus-within:bg-white focus-within:ring-4 focus-within:ring-violet-100 ${open ? "border-violet-300 bg-white ring-4 ring-violet-100" : "border-slate-200"}`}><Search size={18} className="shrink-0 text-slate-400"/><input ref={input} value={query} onFocus={() => setOpen(true)} onChange={(event) => setQuery(event.target.value)} onKeyDown={onKeyDown} type="search" placeholder="Search documents, images, chats…" aria-label="Search your workspace" role="combobox" aria-autocomplete="list" aria-expanded={open} aria-controls="workspace-search-results" className="w-full bg-transparent text-sm outline-none placeholder:text-slate-400"/><span className="hidden items-center gap-1 rounded-md border bg-white px-1.5 py-1 text-[10px] text-slate-400 sm:inline-flex"><Command size={11}/> K</span>{query && <button aria-label="Clear search" onClick={() => { setQuery(""); input.current?.focus(); }} className="rounded p-1 text-slate-400 hover:bg-slate-200"><X size={14}/></button>}</div>
    {open && <div id="workspace-search-results" role="listbox" className="absolute left-0 right-0 top-[calc(100%+10px)] z-50 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl shadow-slate-900/10"><div className="border-b border-slate-100 px-4 py-3"><p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">{query.trim().length < 2 ? "Quick access" : "Workspace results"}</p></div>{query.trim().length < 2 ? <div className="grid grid-cols-2 gap-2 p-3"><Link onClick={() => setOpen(false)} href="/chat" className="flex items-center gap-2 rounded-xl p-3 text-sm hover:bg-violet-50"><span className="rounded-lg bg-violet-100 p-2 text-violet-700"><MessageSquare size={16}/></span>Ask your docs</Link><Link onClick={() => setOpen(false)} href="/social-post" className="flex items-center gap-2 rounded-xl p-3 text-sm hover:bg-violet-50"><span className="rounded-lg bg-pink-100 p-2 text-pink-700"><Sparkles size={16}/></span>Create a post</Link><Link onClick={() => setOpen(false)} href="/image-generator" className="flex items-center gap-2 rounded-xl p-3 text-sm hover:bg-violet-50"><span className="rounded-lg bg-blue-100 p-2 text-blue-700"><ImageIcon size={16}/></span>Generate an image</Link><Link onClick={() => setOpen(false)} href="/documents" className="flex items-center gap-2 rounded-xl p-3 text-sm hover:bg-violet-50"><span className="rounded-lg bg-emerald-100 p-2 text-emerald-700"><FileText size={16}/></span>Manage documents</Link></div> : loading && !results.length ? <div className="flex items-center justify-center gap-2 p-8 text-sm text-slate-500"><LoaderCircle size={16} className="animate-spin"/>Searching…</div> : results.length ? <div className="max-h-[min(60vh,440px)] overflow-y-auto p-2">{results.map((result, index) => { const Icon = icons[result.kind]; return <Link role="option" aria-selected={index === active} key={`${result.kind}-${result.id}`} href={result.href} onClick={() => setOpen(false)} onMouseEnter={() => setActive(index)} className={`flex items-center gap-3 rounded-xl p-3 ${index === active ? "bg-violet-50" : "hover:bg-slate-50"}`}><span className="rounded-xl bg-white p-2.5 text-violet-700 shadow-sm"><Icon size={17}/></span><span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold text-slate-800">{result.title}</span><span className="block truncate text-xs text-slate-500">{result.description}</span></span><ArrowRight size={15} className="text-slate-400"/></Link>; })}</div> : <div className="px-5 py-8 text-center"><Search size={22} className="mx-auto text-slate-300"/><p className="mt-2 text-sm font-medium text-slate-700">No matches for “{query.trim()}”</p><p className="mt-1 text-xs text-slate-400">Try a document title, image prompt, or chat phrase.</p></div>}<div className="flex items-center justify-between border-t border-slate-100 bg-slate-50 px-4 py-2 text-[10px] text-slate-400"><span>Search is private to your workspace</span><span>↑↓ to navigate · Enter to open</span></div></div>}
  </div>;
}
