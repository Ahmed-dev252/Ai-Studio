"use client";

import NextImage from "next/image";

export default function GeneratedPreview({ src, prompt, downloadUrl, isLoading = false }: { src?: string; prompt?: string; downloadUrl?: string; isLoading?: boolean }) {
  if (isLoading) return <div className="flex aspect-square items-center justify-center rounded-2xl border"><span className="animate-pulse text-sm text-muted-foreground">Creating your image…</span></div>;
  if (!src) return <div className="flex aspect-square items-center justify-center rounded-2xl border border-dashed text-sm text-muted-foreground">Your generated image will appear here.</div>;
  return <figure className="overflow-hidden rounded-2xl border bg-card"><NextImage src={src} alt={prompt || "Generated image"} width={1024} height={1024} unoptimized className="aspect-square w-full object-contain bg-slate-950"/><figcaption className="flex items-center justify-between gap-3 p-3"><span className="line-clamp-2 text-xs text-muted-foreground">{prompt}</span>{downloadUrl && <a href={downloadUrl} className="shrink-0 rounded-lg border px-3 py-2 text-sm">Download</a>}</figcaption></figure>;
}
