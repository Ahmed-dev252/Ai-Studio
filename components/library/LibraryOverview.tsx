"use client";

import { useCallback, useEffect, useState } from "react";
import { Download, FileText, Image as ImageIcon, LoaderCircle, RefreshCw } from "lucide-react";
import NextImage from "next/image";

type LibraryData = { documents: Array<{ id: string; name: string; mimeType: string; sizeBytes: number; status: string; createdAt: string }>; images: Array<{ id: string; name: string; type: string; previewUrl: string; downloadUrl: string; createdAt: string }> };
export default function LibraryOverview() {
  const [data, setData] = useState<LibraryData>({ documents: [], images: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    setLoading(true); setError("");
    try { const response = await fetch("/api/library", { cache: "no-store" }); const json = await response.json(); if (!response.ok) throw new Error(json.message ?? "Unable to load your library."); setData(json); }
    catch (e) { setError(e instanceof Error ? e.message : "Unable to load your library."); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { const timer = window.setTimeout(() => { void load(); }, 0); return () => window.clearTimeout(timer); }, [load]);
  return <div className="space-y-8"><div className="flex items-end justify-between"><div><h1 className="text-2xl font-bold">My library</h1><p className="mt-2 text-sm text-muted-foreground">Documents, generated images, and edited versions.</p></div><button onClick={() => void load()} className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm"><RefreshCw size={15} className={loading ? "animate-spin" : ""}/>Refresh</button></div>{error && <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</p>}{loading ? <div className="flex justify-center py-16"><LoaderCircle className="animate-spin"/></div> : <><section className="space-y-4"><div className="flex items-center gap-2"><FileText size={18}/><h2 className="font-semibold">Documents</h2><span className="text-xs text-muted-foreground">{data.documents.length}</span></div>{data.documents.length ? <div className="grid gap-3 md:grid-cols-2">{data.documents.map((doc) => <article key={doc.id} className="flex items-center gap-3 rounded-xl border bg-card p-4"><FileText className="shrink-0 text-primary"/><div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{doc.name}</p><p className="mt-1 text-xs capitalize text-muted-foreground">{doc.status} · {(doc.sizeBytes / 1024 / 1024).toFixed(2)} MB</p></div></article>)}</div> : <p className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">No documents yet.</p>}</section><section className="space-y-4"><div className="flex items-center gap-2"><ImageIcon size={18}/><h2 className="font-semibold">Images</h2><span className="text-xs text-muted-foreground">{data.images.length}</span></div>{data.images.length ? <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-5">{data.images.map((image) => <article key={image.id} className="overflow-hidden rounded-xl border bg-card"><NextImage src={image.previewUrl} alt={image.name} width={500} height={500} unoptimized className="aspect-square w-full object-cover"/><div className="flex items-center justify-between gap-2 p-3"><div className="min-w-0"><p className="truncate text-sm font-medium">{image.name}</p><p className="text-xs capitalize text-muted-foreground">{image.type}</p></div><a href={image.downloadUrl} aria-label="Download image" className="rounded-lg border p-2"><Download size={15}/></a></div></article>)}</div> : <p className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">No images yet.</p>}</section></>}</div>;
}
