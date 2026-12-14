"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, FileText, History, Image as ImageIcon, LoaderCircle } from "lucide-react";

type Activity = { id: string; name: string; createdAt: string; kind: "document" | "image"; detail: string; href: string };
export default function RecentActivity() {
  const [items, setItems] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    const timer = window.setTimeout(() => {
      void fetch("/api/library", { cache: "no-store" }).then(async (response) => {
        const data = await response.json(); if (!response.ok) throw new Error(data.message ?? "Could not load recent activity.");
        const documents: Activity[] = (data.documents ?? []).map((item: { id: string; name: string; createdAt: string; status: string }) => ({ id: `doc-${item.id}`, name: item.name, createdAt: item.createdAt, kind: "document", detail: `Document · ${item.status}`, href: "/documents" }));
        const images: Activity[] = (data.images ?? []).map((item: { id: string; name: string; createdAt: string; type: string }) => ({ id: `img-${item.id}`, name: item.name, createdAt: item.createdAt, kind: "image", detail: `Image · ${item.type}`, href: item.type === "uploaded" ? "/image-editor" : "/library" }));
        setItems([...documents, ...images].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).slice(0, 6));
      }).catch((e) => setError(e instanceof Error ? e.message : "Could not load recent activity.")).finally(() => setLoading(false));
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);
  return <section className="rounded-2xl border bg-card p-6"><div className="flex items-center justify-between"><div><h2 className="text-lg font-bold">Recent activity</h2><p className="mt-1 text-sm text-muted-foreground">Your latest documents and image work.</p></div><History size={21} className="text-muted-foreground"/></div>{loading ? <div className="flex justify-center py-10"><LoaderCircle className="animate-spin text-muted-foreground"/></div> : error ? <p role="alert" className="mt-5 text-sm text-red-600">{error}</p> : items.length ? <div className="mt-5 divide-y">{items.map((item) => <Link key={item.id} href={item.href} className="flex items-center gap-3 py-3"><span className="rounded-xl bg-primary/10 p-2 text-primary">{item.kind === "document" ? <FileText size={18}/> : <ImageIcon size={18}/>}</span><span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium">{item.name}</span><span className="text-xs text-muted-foreground">{item.detail} · {new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(new Date(item.createdAt))}</span></span><ArrowRight size={16} className="text-muted-foreground"/></Link>)}</div> : <div className="py-8 text-center"><p className="text-sm text-muted-foreground">No activity yet. Upload a document or create an image to get started.</p><div className="mt-4 flex justify-center gap-3"><Link href="/documents" className="rounded-lg border px-3 py-2 text-sm">Add documents</Link><Link href="/image-generator" className="rounded-lg bg-primary px-3 py-2 text-sm text-primary-foreground">Create image</Link></div></div>}</section>;
}
