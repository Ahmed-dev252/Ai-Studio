"use client";

import { useCallback, useEffect, useState } from "react";
import { Download, Image as ImageIcon, LoaderCircle, RefreshCw, Trash2 } from "lucide-react";
import NextImage from "next/image";

type ImageItem = { id: string; name: string; assetType: string; prompt: string; previewUrl: string; downloadUrl: string; createdAt: string };

export default function ImageLibrary() {
  const [images, setImages] = useState<ImageItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState("");
  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const response = await fetch("/api/images?limit=60", { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message ?? "Could not load images.");
      setImages(data.images ?? []);
    } catch (e) { setError(e instanceof Error ? e.message : "Could not load images."); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { const timer = window.setTimeout(() => { void load(); }, 0); return () => window.clearTimeout(timer); }, [load]);
  async function remove(id: string) {
    if (!window.confirm("Delete this image permanently?")) return;
    setBusyId(id);
    try {
      const response = await fetch(`/api/images/${id}`, { method: "DELETE" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message ?? "Delete failed.");
      setImages((items) => items.filter((item) => item.id !== id));
    } catch (e) { setError(e instanceof Error ? e.message : "Delete failed."); }
    finally { setBusyId(""); }
  }
  return <section className="space-y-6">
    <div className="flex flex-wrap items-end justify-between gap-4"><div><h1 className="text-2xl font-bold">Image library</h1><p className="mt-2 text-sm text-muted-foreground">Your generated, edited, and uploaded images.</p></div><button onClick={() => void load()} className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm"><RefreshCw size={15} className={loading ? "animate-spin" : ""}/>Refresh</button></div>
    {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</p>}
    {loading ? <div className="flex items-center justify-center gap-2 py-20 text-sm text-muted-foreground"><LoaderCircle className="animate-spin"/>Loading images…</div> : images.length === 0 ? <div className="rounded-2xl border border-dashed p-12 text-center"><ImageIcon className="mx-auto text-muted-foreground"/><p className="mt-3 font-medium">Your library is empty</p><p className="mt-1 text-sm text-muted-foreground">Generate or upload an image to see it here.</p></div> : <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">{images.map((image) => <article key={image.id} className="overflow-hidden rounded-2xl border bg-card"><a href={image.previewUrl} target="_blank" rel="noreferrer"><NextImage src={image.previewUrl} alt={image.name} width={640} height={640} unoptimized className="aspect-square w-full object-cover"/></a><div className="space-y-2 p-3"><div className="flex items-center justify-between gap-2"><span className="truncate text-sm font-semibold">{image.name}</span><span className="shrink-0 rounded-full bg-muted px-2 py-1 text-[10px] capitalize">{image.assetType}</span></div><p className="line-clamp-2 min-h-8 text-xs text-muted-foreground">{image.prompt}</p><div className="flex justify-end gap-2"><a aria-label="Download image" className="rounded-lg border p-2 hover:bg-muted" href={image.downloadUrl}><Download size={15}/></a><button disabled={busyId === image.id} aria-label="Delete image" onClick={() => void remove(image.id)} className="rounded-lg border p-2 text-red-600 hover:bg-red-50 disabled:opacity-50">{busyId === image.id ? <LoaderCircle size={15} className="animate-spin"/> : <Trash2 size={15}/>}</button></div></div></article>)}</div>}
  </section>;
}
